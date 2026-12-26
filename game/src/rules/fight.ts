import { RULES } from './balance.ts';
import { ATTACKS, inflicts, moveAt, moveOf, perk, ripeOf } from './creature.ts';
import type { Creature } from './creature.ts';
import { hits, isCritical } from './aim.ts';
import { concentrate } from './focus.ts';
import { goesFirst, luckyForce, weight } from './force.ts';
import { held, passing } from './guard.ts';
import { rusesOf, standsOf } from './lives.ts';
import { foresight } from './foresight.ts';
import { isCalm, scheme, worst } from './mind.ts';
import { PARTS, STATUSES } from './moves.ts';
import type { FullMove, MoveId, Part, Stance, Status } from './moves.ts';
import { sample } from './rng.ts';
import type { Dice } from './rng.ts';
import type { Stat } from './species.ts';
import { addCharge, afflict, brokenParts, crack, harm, heal, lose, other, over, shift, snap, stand, steal, drink } from './wounds.ts';

export type Side = 'you' | 'foe';
export type Rank = keyof typeof RULES.tough;
export type Fighter = {
  readonly creature: Creature;
  readonly rank: Rank;
  hp: number; // 1 is full health
  readonly parts: Record<Part, number>; // 1 is whole, 0 is broken
  readonly charge: Record<MoveId, number>;
  readonly status: Record<Status, number>; // turns left
  readonly mods: Record<Stat, number>;
  focus: number; // has to last a whole area
  stale: number; // turns spent guarding or hiding in a row
  shed: boolean; // its antlers broke in place of a part
  spent: boolean; // it has used the move that works once per fight
  drank: boolean; // a camel has used its hump
  raged: boolean; // its glands have had their once a fight
  ruse: number; // how often it can still play dead and get away
  last: number; // Last Stands still to come
  edge: boolean; // its next attack cannot miss, and is a critical hit
  quick: boolean; // it dodged, so it moves twice next turn
  sneak: number; // how much harder the next blow lands, and it cannot miss; 1 is an ordinary blow
  ringing: 'not yet' | 'now' | 'spent'; // a headbanger's first guarded hit of the fight: the next blow stuns
  awake: boolean; // a rude awakening has had its once a fight
  streak: number; // attacks in a row
  waited: number; // turns since its last attack, for a patient hunter
  wall: number; // the highest charge its guard stops this turn
  stance: Stance;
};
export type Plan = { readonly move: MoveId; readonly aim: Part; readonly focus: boolean };
export type Intent = Plan & { readonly shown: MoveId }; // what its stance shows; a feint shows something else
export type Fight = { readonly you: Fighter; readonly foe: Fighter; intent: Intent; turn: number; first: Side; blow: MoveId };

type Result = 'hit' | 'guarded' | 'dodged' | 'done' | 'broken' | 'stunned';
export type FightEvent = { readonly after: Fight } & (
  | { readonly kind: 'move'; readonly by: Side; readonly id: MoveId; readonly move: FullMove; readonly aim: Part; readonly result: Result; readonly damage: number; readonly critical: boolean; readonly full: boolean } // full: made at full charge
  | { readonly kind: 'status'; readonly on: Side; readonly status: Status }
  | { readonly kind: 'harm'; readonly on: Side; readonly from: 'bleed' | 'poison' | 'thorns' }
  | { readonly kind: 'ruse'; readonly on: 'you' } // it only played dead, and gets away
  | { readonly kind: 'life'; readonly on: 'you' } // a cat loses one of its lives, and goes home whole
  | { readonly kind: 'last'; readonly on: Side }
  | { readonly kind: 'left'; readonly on: 'foe'; readonly friend: boolean }
);
export type Blow = { readonly by: Side; readonly plan: Plan; readonly move: FullMove };
export type Table = { readonly dice: Dice; readonly fight: Fight; readonly events: FightEvent[]; readonly imagined?: boolean };

export const freshCharge = (): Record<MoveId, number> => ({ bite: RULES.start, leg: RULES.start, body: RULES.start, call: RULES.start, special: RULES.start, guard: RULES.start });


export const fighter = (creature: Creature, rank: Rank): Fighter => ({
  creature, rank, hp: 1, stale: 0, spent: false, shed: false, drank: false, raged: false, waited: 0, stance: 'open', last: standsOf(creature, rank), ruse: rusesOf(creature, rank), sneak: 1, edge: false, quick: false, ringing: 'not yet', awake: false, streak: 0, wall: 0, charge: freshCharge(),
  parts: { head: 1, body: 1, legs: 1, tail: 1 },
  status: { bleed: 0, poison: 0, stun: 0, blind: 0, fear: 0, rage: 0 },
  mods: { health: 0, attack: 0, defense: 0, speed: 0, dodge: 0, senses: 0 },
  focus: RULES.focus,
});

// A blow that connects: what it does to health, to the part, and to charge.
interface Struck { readonly result: Result; readonly damage: number; readonly critical: boolean; readonly saved: boolean }
const land = (table: Table, blow: Blow): Struck => {
  const { by, plan: { move: id, aim }, move } = blow;
  const [me, them] = [table.fight[by], table.fight[other(by)]];
  const through = passing(me, them, blow);
  const guarded = through === 0;
  const critical = !guarded && isCritical(table.dice, me, them, id);
  const luck = guarded ? 0 : (critical ? RULES.critical : 1) * luckyForce(table.dice);
  const { force, damage } = weight(table.fight, blow, through * luck);
  const saved = lose(table, other(by), damage);
  const whole = brokenParts(them);
  crack(them, aim, force * (1 + move.maim));
  if (move.splash !== undefined) crack(them, move.splash, force);
  heal(me, move.feeds * damage);
  heal(me, RULES.boneMeal * perk(me.creature, 'bone eater') * (brokenParts(them) - whole));
  if (!guarded) addCharge(them, -move.drain);
  if (guarded) held(them);
  if (by === 'you') table.fight.blow = id;
  return { result: guarded ? 'guarded' : 'hit', damage, critical, saved };
};

// Guarding or rolling up, it stops blows charged no higher than the move itself.
const takeStance = (me: Fighter, { plan, move }: Blow): void => {
  me.stance = move.stance;
  me.stale = move.stance !== 'open' ? me.stale + 1 : 0;
  me.wall = me.charge[plan.move];
};

const stopped = (result: Result): Struck => ({ result, damage: 0, critical: false, saved: false });
// What some animals make of a dodge.
const slipped = (me: Fighter): void => {
  addCharge(me, RULES.zigzag * perk(me.creature, 'zigzag'));
  me.edge ||= perk(me.creature, 'phantom') > 0;
  me.quick ||= perk(me.creature, 'blur') > 0;
};

const attempt = (table: Table, blow: Blow, whole: Fighter['parts']): Struck => {
  const { by, move } = blow;
  const me = table.fight[by];
  if (me.status.stun > 0) return stopped('stunned');
  if (me.parts[move.part] === 0 && whole[move.part] > 0 && perk(me.creature, 'unstoppable') === 0) return stopped('broken');
  takeStance(me, blow);
  me.spent ||= move.once > 0;
  if (move.power === 0) {
    me.streak = 0;
    return stopped('done');
  }
  const them = table.fight[other(by)];
  const struck = hits(table.dice, me, them, blow.plan.move, move) ? land(table, blow) : stopped('dodged');
  if (struck.result === 'dodged') slipped(them);
  me.sneak = 1;
  me.edge = false;
  me.streak += 1;
  me.waited = -1; // this turn does not count
  return struck;
};

const perform = (table: Table, by: Side, plan: Plan, whole: Fighter['parts']): void => {
  const me = table.fight[by];
  const move = moveAt(me, plan.move);
  if (move === null) throw new Error(`no ${plan.move} to use`);
  const full = me.charge[plan.move] === RULES.full;
  const { result, damage, critical, saved } = attempt(table, { by, plan, move }, whole);
  if (result === 'stunned') me.status.stun = 0;
  table.events.push({ kind: 'move', by, id: plan.move, move, aim: plan.aim, result, damage, critical, full, ...snap(table) });
  if (saved) stand(table, other(by));
  if (result === 'guarded' && move.far === 0) harm(table, by, 'thorns', RULES.quills * perk(table.fight[other(by)].creature, 'quills'));
  if (result === 'hit' || result === 'done') follow(table, by, plan, move);
};

// What waits for a clean hit: a loaded blow, a thief.
const movedBefore = ({ events }: Table, side: Side): MoveId | null => events.flatMap((event) => (event.kind === 'move' && event.by === side ? [event.id] : []))[0] ?? null;
const strike = (table: Table, by: Side, used: MoveId): void => {
  const [me, them] = [table.fight[by], table.fight[other(by)]];
  if (me.ringing === 'now') {
    afflict(table, other(by), 'stun');
    me.ringing = 'spent';
  }
  if (perk(me.creature, 'nine tails') > 0) steal(me, them, { mine: used, theirs: movedBefore(table, other(by)) });
};

// Some hides hurt whoever strikes the body, and the body of a stink bomb blinds it.
const touch = (table: Table, by: Side, aim: Part, { power, far }: FullMove): void => {
  const { creature } = table.fight[other(by)];
  if (power === 0 || far > 0) return;
  if (aim === 'body') harm(table, by, 'thorns', RULES.thorns * perk(creature, 'thorns'));
  if (aim === 'body' && perk(creature, 'stinks') > 0) afflict(table, by, 'blind');
};

// Every status a move is charged enough for. A swift one comes too late if the enemy went first.
const infect = (table: Table, by: Side, id: MoveId, { swift, inflict }: FullMove): void => {
  const { creature, charge } = table.fight[by];
  const late = swift > 0 && table.fight.first !== by ? inflict : null;
  for (const status of inflicts(creature, id)) if (status !== late && charge[id] >= ripeOf(creature, id, status)) afflict(table, other(by), status);
};

// What comes after a clean hit or a call: weaker stats, thorns and statuses.
const follow = (table: Table, by: Side, plan: Plan, move: FullMove): void => {
  const { move: id } = plan;
  const [me, them] = [table.fight[by], table.fight[other(by)]];
  const loud = id === 'call' ? 1 + perk(me.creature, 'loudmouth') : 1;
  shift(them, move.sap, loud);
  shift(me, move.lift, loud);
  if (move.power > 0) strike(table, by, id);
  touch(table, by, plan.aim, move);
  if (id === 'bite' && perk(me.creature, 'ghost saber') > 0) afflict(table, other(by), 'bleed');
  if (move.self !== undefined) afflict(table, by, move.self);
  infect(table, by, id, move);
};

// Every move gains a charge but the one just used, which starts over. A stunned animal used nothing, so it keeps the charge it had ready.
const recharge = ({ events }: Table, me: Fighter, side: Side, used: MoveId): void => {
  const ready = me.charge[used];
  const dazed = events.some((event) => event.kind === 'move' && event.by === side && event.result === 'stunned');
  addCharge(me, me.status.fear > 0 ? -1 : 1);
  if (dazed) me.charge[used] = ready;
  else me.charge[used] = used === 'guard' && perk(me.creature, 'tireless') > 0 ? Math.max(1, me.charge.guard - RULES.fortress) : 1;
};

// Adrenal glands: once it is badly hurt it flies into a rage, from the next turn on.
const flare = (table: Table, side: Side): void => {
  const me = table.fight[side];
  if (me.raged || me.hp <= 0 || me.hp >= 0.5 || perk(me.creature, 'glands') === 0) return;
  me.raged = true;
  afflict(table, side, 'rage');
};

const rest = (table: Table, side: Side, used: MoveId): void => {
  const me = table.fight[side];
  harm(table, side, 'bleed', Number(me.status.bleed > 0) * RULES.bleed * (1 + RULES.deep * perk(table.fight[other(side)].creature, 'ghost saber')));
  harm(table, side, 'poison', Number(me.status.poison > 0) * RULES.poison);
  recharge(table, me, side, used);
  drink(me);
  me.stance = 'open';
  me.waited = Math.min(RULES.patient, me.waited + 1);
  if (table.fight.turn % 3 === 2 && perk(me.creature, 'evergreen') > 0) {
    for (const part of PARTS) me.parts[part] = Math.max(me.parts[part], RULES.regrow);
    heal(me, RULES.sap);
  }
  for (const status of STATUSES) if (status !== 'stun' && status !== 'poison') me.status[status] = Math.max(0, me.status[status] - 1);
  flare(table, side);
};

// The three basic attacks never start alike, and nobody knows beforehand which one is ahead: that one gets through a first guard.
const stagger = (dice: Dice, me: Fighter): void => {
  for (const [i, id] of sample(dice, ATTACKS, ATTACKS.length).entries()) me.charge[id] = Math.min(RULES.full, me.charge[id] + (i - 1) * RULES.apart);
};

export const begin = (dice: Dice, you: Fighter, foe: Fighter): Fight => {
  stagger(dice, you);
  stagger(dice, foe);
  if (perk(you.creature, 'unseen') > 0 && perk(foe.creature, 'no stun') === 0) foe.status.stun = 1;
  if (perk(you.creature, 'devil horns') > 0 && perk(foe.creature, 'no fear') === 0) foe.status.fear = RULES.horned;
  const fight: Fight = { you, foe, turn: 0, first: 'you', blow: 'bite', intent: { move: 'bite', shown: 'bite', aim: 'body', focus: false } };
  fight.intent = scheme(dice, foe, you, foresight(dice, fight, rehearse));
  return fight;
};

// Everything a turn does, up to what the enemy plans next.
const playTurn = (dice: Dice, fight: Fight, plan: Plan, imagined = false): FightEvent[] => {
  const table: Table = { dice, fight, events: [], imagined };
  const { you, foe, intent } = fight;
  const whole = { you: { ...you.parts }, foe: { ...foe.parts } };
  if (plan.focus) concentrate(you, plan.move);
  const plans = { you: plan, foe: intent };
  const first = goesFirst(fight, plan.move, intent.move);
  fight.first = first;
  const again = (['you', 'foe'] as const).filter((side) => fight[side].quick);
  you.quick = false;
  foe.quick = false;
  for (const by of [first, other(first), ...again]) if (!over(fight) && !(by === 'foe' && isCalm(foe))) perform(table, by, plans[by], whole[by]);
  for (const side of ['you', 'foe'] as const) if (!over(fight)) rest(table, side, plans[side].move);
  fight.turn += 1;
  return table.events;
};
// The same with only a plain plan for the next turn: for whoever imagines how a fight could go.
export const rehearse = (dice: Dice, fight: Fight, plan: Plan): void => {
  playTurn(dice, fight, plan, true);
  fight.intent = scheme(dice, fight.foe, fight.you);
};
export const takeTurn = (dice: Dice, fight: Fight, plan: Plan): FightEvent[] => {
  const events = playTurn(dice, fight, plan);
  if (!over(fight)) fight.intent = scheme(dice, fight.foe, fight.you, foresight(dice, fight, rehearse));
  return events;
};

// Turning your back: it uses the best attack it has ready, whatever it was planning.
const parting = ({ you, foe }: Fight): Plan => (isCalm(foe) ? { move: 'guard', aim: 'body', focus: false } : { move: worst(foe, you).id, aim: 'body', focus: false });
export const partingHit = (dice: Dice, fight: Fight): FightEvent[] => {
  const table: Table = { dice, fight, events: [] };
  perform(table, 'foe', parting(fight), { ...fight.foe.parts });
  return table.events;
};

// Whether this blow would finish the enemy this turn: the same dice, played out on a copy.
const kills = (dice: Dice, fight: Fight, plan: Plan): boolean => {
  const dream = structuredClone(fight);
  playTurn({ seed: dice.seed }, dream, plan);
  return dream.foe.hp <= 0;
};

// A calm animal: hit it and it is gone before the blow lands, unless that blow would kill it. Guard long enough and it trusts you.
export const parley = (dice: Dice, fight: Fight, plan: Plan): FightEvent[] => {
  const power = moveOf(fight.you.creature, plan.move)?.power ?? 0;
  if (power > 0 && !kills(dice, fight, plan)) return [{ kind: 'left', on: 'foe', friend: false, after: structuredClone(fight) }];
  const events = takeTurn(dice, fight, plan);
  return fight.you.stale < RULES.trust ? events : [...events, { kind: 'left', on: 'foe', friend: true, after: structuredClone(fight) }];
};
