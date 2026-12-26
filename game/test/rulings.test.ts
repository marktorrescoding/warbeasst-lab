import assert from 'node:assert/strict';
import { canAim, chanceOf, oddsOf } from '../src/rules/aim.ts';
import { RULES } from '../src/rules/balance.ts';
import { born, builds, moveAt, moveOf, purebred } from '../src/rules/creature.ts';
import type { Creature } from '../src/rules/creature.ts';
import { begin, fighter } from '../src/rules/fight.ts';
import type { Fight, Fighter } from '../src/rules/fight.ts';
import { forecast, strength, weight } from '../src/rules/force.ts';
import { fightPlans } from '../src/rules/game.ts';
import { BASICS, PARTS } from '../src/rules/moves.ts';
import type { MoveId, MutationId, Status } from '../src/rules/moves.ts';
import { lastBossOf } from '../src/rules/pack.ts';
import { AREA_IDS, species } from '../src/rules/species.ts';
import type { SpeciesId } from '../src/rules/species.ts';
import { check, landed, SEEDS } from './arena.ts';

const close = (actual: number, expected: number): void => { assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`); };
const met = (you: SpeciesId, foe: SpeciesId): Fight => begin({ seed: 1 }, fighter(born(purebred(you)), 'player'), fighter(born(purebred(foe)), 'prey'));
const aims = (fight: Fight, id: MoveId): string[] => [...new Set(fightPlans(fight).filter(({ move }) => move === id).map(({ aim }) => aim))];

const tusks = (charge: number) => landed({ you: 'mammoth', move: 'special', prepare: ({ you }) => { you.charge.special = charge; } });
const targets = (id: SpeciesId) => new Set(SEEDS.map((seed) => begin({ seed }, fighter(born(purebred(id)), 'player'), fighter(born(purebred('bison')), 'prey')).intent.aim));
const claws = (charge: number) => landed({ you: 'megatherium', move: 'special', foeMove: 'guard', prepare: ({ you, foe }) => { you.charge.special = charge; foe.charge.guard = RULES.full; } }).yours.result;
const jaws = (foeMove: MoveId, charge = 3) => landed({ you: 'hippo', move: 'special', foeMove, prepare: ({ you, foe }) => { you.hp = 0.5; you.charge.special = charge; foe.charge.guard = RULES.full; } });
const maul = (charge: number): boolean => landed({ you: 'grizzly', move: 'special', prepare: ({ you }) => { you.charge.special = charge; } }).fight.foe.status.bleed > 0;
// Whether its special, at this charge, gives the enemy a status.
const leaves = (you: SpeciesId, status: Status, charge: number, foe: SpeciesId = 'bison'): boolean =>
  landed({ you, foe, move: 'special', prepare: (fight) => { fight.you.charge.special = charge; } }).events.some((event) => event.kind === 'status' && event.on === 'foe' && event.status === status);
const share = (creature: Creature): number => {
  const [boss, player] = (['boss', 'player'] as const).map((rank) => fighter(creature, rank));
  const target = fighter(born(purebred('dog')), 'player');
  assert.ok(boss !== undefined && player !== undefined);
  const move = moveAt(boss, 'bite');
  assert.ok(move !== null);
  return strength(boss, target, 'bite', move) / strength(player, target, 'bite', move);
};

// ---------- numbers Nick has ruled ----------
const signature = (id: SpeciesId) => moveOf(born(purebred(id)), 'special');
check('the numbers he has settled are the ones in the game', () => {
  assert.deepEqual([RULES.sore.step, RULES.outrun.step, RULES.outrun.most, RULES.horned, RULES.ego, RULES.humbled], [0.08, 0.15, 0.45, 1, 0.3, 0.3]);
  assert.deepEqual([RULES.spread.least, RULES.spread.most, RULES.leastHit], [0.85, 1, 0.3]);
  assert.deepEqual([signature('giraffe')?.power, signature('skunk')?.power, signature('skunk')?.ripe], [0.55, 1, 4]);
  assert.deepEqual([signature('daeodon')?.power, signature('daeodon')?.maim, signature('daeodon')?.peak], [1.1, 1, { power: 1.4 }]);
  assert.deepEqual([BASICS.claw.power, BASICS.claw.raw, BASICS.kick.power, BASICS.punch.power], [0.9, 0.4, 0.95, 0.95]);
  assert.equal(Object.values(species('spidermonkey').stats).join(''), '232443');
});

// ---------- a mammoth and a zebra: no aiming ----------
check('a tusk charge always hits the body, and at full charge the legs as well, with nothing extra for the body', () => {
  const fight = met('mammoth', 'bison');
  fight.you.charge.special = RULES.full;
  assert.deepEqual([aims(fight, 'special'), aims(fight, 'bite')], [['body'], [...PARTS]]);
  const [five, six] = [tusks(5), tusks(RULES.full)];
  assert.deepEqual([five.fight.foe.parts.legs, six.fight.foe.parts.legs < 1], [1, true]);
  const step = (RULES.chargeBase + RULES.chargeStep * RULES.full) / (RULES.chargeBase + RULES.chargeStep * 5);
  close(six.yours.damage / five.yours.damage, step);
});
check('nobody can aim at a zebra or land a critical hit on it, unless they hear where it is', () => {
  const fight = met('lynx', 'zebra');
  assert.deepEqual(aims(fight, 'bite'), ['body']);
  fight.you.edge = true;
  assert.equal(oddsOf(fight, 'you', { move: 'bite', aim: 'body', focus: false })?.critical, 0);
  fight.you.creature.mutations.push('echo');
  assert.deepEqual([canAim(fight.you, fight.foe, 'bite'), oddsOf(fight, 'you', { move: 'bite', aim: 'body', focus: false })?.critical], [true, 1]);
});
check('an enemy does not aim at a zebra either', () => {
  assert.deepEqual([[...targets('zebra')], targets('horse').size > 1], [['body'], true]);
});

// ---------- what a move does besides damage ----------
check('giant claws go through a guard at full charge only', () => {
  assert.deepEqual([claws(5), claws(RULES.full)], ['guarded', 'hit']);
});
check('river jaws heal by a share of the damage, and nothing through a guard', () => {
  const { fight, yours } = jaws('call');
  close(fight.you.hp - 0.5, 0.2 * yours.damage);
  close(jaws('guard').fight.you.hp, 0.5);
});
check('a maul makes the enemy bleed from the usual charge', () => {
  assert.deepEqual([maul(RULES.ripe.bleed - 1), maul(RULES.ripe.bleed)], [false, true]);
});
check('a neck swing can be dodged, slows, and stuns at full charge only', () => {
  const move = moveOf(born(purebred('giraffe')), 'special');
  assert.deepEqual([move?.sure, move?.sap], [0, { speed: -1 }]);
  assert.deepEqual([leaves('giraffe', 'stun', RULES.full - 1), leaves('giraffe', 'stun', RULES.full)], [false, true]);
});
check('a cliff pounce stuns at full charge, but only when it goes first, and defense counts', () => {
  assert.deepEqual([leaves('snowleopard', 'stun', RULES.full - 1), leaves('snowleopard', 'stun', RULES.full), leaves('snowleopard', 'stun', RULES.full, 'cheetah')], [false, true, false]);
  assert.equal(moveOf(born(purebred('snowleopard')), 'special')?.raw, 0);
});
check('a peekaboo is a punch that blinds, and takes the legs of a spider monkey', () => {
  const move = moveOf(born(purebred('spidermonkey')), 'special');
  assert.deepEqual([move?.power, move?.part], [BASICS.punch.power, BASICS.punch.part]);
  assert.deepEqual([leaves('spidermonkey', 'blind', 3), leaves('spidermonkey', 'blind', 4)], [false, true]);
});

// ---------- the hare ----------
check('a hare is harder to hit than its dodge alone makes it', () => {
  const [hare, plain] = [met('bison', 'hare'), met('bison', 'hare')];
  Object.assign(plain.foe, { creature: { ...plain.foe.creature, genome: { ...plain.foe.creature.genome, special: 'bison' } } });
  const hit = [plain, hare].map((fight) => oddsOf(fight, 'you', { move: 'body', aim: 'body', focus: false })?.hit ?? 0);
  close((hit[0] ?? 0) - (hit[1] ?? 0), 0.15);
});

// ---------- the sable antelope ----------
const hunts = (you: SpeciesId, foe: SpeciesId): number => {
  const fight = met(you, foe);
  const move = moveAt(fight.you, 'bite');
  assert.ok(move !== null);
  return weight(fight, { by: 'you', plan: { move: 'bite', aim: 'body', focus: false }, move }).damage / strength(fight.you, fight.foe, 'bite', move);
};
check('a sable antelope hits harder when the enemy has the higher health number, and only then', () => {
  assert.deepEqual([species('sable').stats.health, species('dog').stats.health], [3, 3]);
  close(hunts('sable', 'moose'), 1.2);
  for (const foe of ['dog', 'lynx'] as const) close(hunts('sable', foe), 1);
  close(hunts('cougar', 'moose'), 1);
});

// ---------- a part that never breaks ----------
check('a wombat slams from its first level, straight through a guard', () => {
  const slams = born(purebred('wombat'));
  assert.deepEqual([moveOf(slams, 'body')?.name, moveOf(slams, 'body')?.breach, moveOf(born(purebred('buffalo')), 'body')?.name], ['body slam', 1, 'shove']);
});

// ---------- claw, kick and punch ----------
// What a leg attack does with nothing special about the enemy, and with one thing changed.
const KINDS = { claw: 'wolf', kick: 'zebra', punch: 'gorilla' } as const;
const legBlow = (kind: keyof typeof KINDS, change: (them: Fighter) => void = () => {}, aim: 'head' | 'body' = 'body') => {
  const fight = begin({ seed: 1 }, fighter(born(purebred(KINDS[kind])), 'player'), fighter(born(purebred('capybara')), 'player'));
  change(fight.foe);
  const move = moveOf(fight.you.creature, 'leg');
  assert.ok(move);
  const { force, damage } = weight(fight, { by: 'you', plan: { move: 'leg', aim, focus: false }, move });
  return { damage, torn: force * (1 + move.maim) };
};
type Kind = keyof typeof KINDS;
const best = (score: (kind: Kind) => number): Kind[] => {
  const all = (['claw', 'kick', 'punch'] as const).map((kind) => ({ kind, value: Math.round(score(kind) * 1e6) }));
  const most = Math.max(...all.map(({ value }) => value));
  return all.filter(({ value }) => value === most).map(({ kind }) => kind);
};
const gain = (kind: Kind, change: (them: Fighter) => void): number => legBlow(kind, change).damage / legBlow(kind).damage;
check('claw, kick and punch are each best at one thing, and a claw is the weakest where there is no defense', () => {
  assert.ok(BASICS.claw.power < Math.min(BASICS.kick.power, BASICS.punch.power));
  assert.deepEqual(best((kind) => gain(kind, (them) => { them.mods.defense = 4; })), ['claw']);
  assert.deepEqual(best((kind) => legBlow(kind).torn / legBlow(kind).damage), ['kick']);
  assert.deepEqual(best((kind) => gain(kind, (them) => { them.hp = 0.3; })), ['punch']);
});
check('a bone crusher always breaks parts faster, and has more power at full charge only', () => {
  const pig = born(purebred('daeodon'));
  const at = (special: number) => { const me = fighter(pig, 'player'); me.charge.special = special; return moveAt(me, 'special'); };
  const [usual, full] = [at(RULES.full - 1), at(RULES.full)];
  assert.ok(usual !== null && full !== null && usual.maim > 0 && usual.maim === full.maim && full.power > usual.power);
  const promised = (special: number): number => { const fight = met('daeodon', 'bison'); fight.you.charge.special = special; const plan = { move: 'special', aim: 'body', focus: false } as const; return forecast(fight, plan) / strength(fight.you, fight.foe, 'special', usual); };
  close(promised(RULES.full - 1), 1);
  close(promised(RULES.full), full.power / usual.power);
});
check('aimed at a part, all three lose the same', () => {
  for (const kind of ['claw', 'kick', 'punch'] as const) assert.ok(Math.abs(legBlow(kind, () => {}, 'head').damage / legBlow(kind).damage - RULES.aimed) < 1e-9, kind);
});

// ---------- spines ----------
const pricks = (move: MoveId, aim: 'head' | 'body'): boolean =>
  landed({ you: 'bison', foe: 'dog', move, aim, prepare: ({ foe }) => { foe.creature.mutations.push('spines'); } }).events.some((event) => event.kind === 'harm' && event.from === 'thorns');
check('spines hurt whoever strikes the body, with any attack, and nobody who aims elsewhere', () => {
  assert.deepEqual([pricks('bite', 'body'), pricks('body', 'body'), pricks('bite', 'head')], [true, true, false]);
});

// ---------- adrenal glands ----------
const flares = (hp: number, raged = false, mutations: readonly MutationId[] = ['adrenal']) => {
  const { you } = landed({ you: 'wolf', foe: 'bison', move: 'call', foeMove: 'call', prepare: (fight) => { fight.you.creature.mutations.push(...mutations); fight.you.hp = hp; fight.you.raged = raged; } }).fight;
  return you.status.rage;
};
check('adrenal glands enrage it once a fight, for the full three turns, and only below half health', () => {
  assert.deepEqual([flares(0.4), flares(0.4, true), flares(0.6), flares(0.4, false, [])], [3, 0, 0, 0]);
});

// ---------- the camel ----------
const drinks = (hp: number, drank = false) => {
  const { you } = landed({ you: 'camel', foe: 'bison', move: 'call', foeMove: 'call', prepare: (fight) => { fight.you.hp = hp; fight.you.drank = drank; } }).fight;
  return { healed: Math.round((you.hp - hp) * 100), drank: you.drank };
};
check('a camel heals 10% once a fight, and only below half health', () => {
  assert.deepEqual([drinks(0.4), drinks(0.4, true), drinks(0.6)], [{ healed: 10, drank: true }, { healed: 0, drank: true }, { healed: 0, drank: false }]);
});

// ---------- the moose ----------
const shedding = (foe: SpeciesId, shed = false) => {
  const { foe: them } = landed({ you: 'bison', foe, move: 'bite', aim: 'legs', prepare: (fight) => { fight.foe.parts.legs = 0.05; fight.foe.shed = shed; } }).fight;
  return { legs: them.parts.legs, shed: them.shed, hurt: them.hp < 1 };
};
check('a moose loses its antlers instead of a part: the part stays as it was, the blow still hurts', () => {
  assert.deepEqual(shedding('moose'), { legs: 0.05, shed: true, hurt: true });
});
check('it sheds once a fight, and only an animal with the ability does', () => {
  assert.equal(shedding('moose', true).legs, 0);
  assert.deepEqual(shedding('bison'), { legs: 0, shed: false, hurt: true });
  assert.equal(fighter(born(purebred('moose')), 'player').shed, false);
});
check('a blow that breaks nothing leaves the antlers on', () => {
  const { foe } = landed({ you: 'bison', foe: 'moose', move: 'bite', aim: 'legs' }).fight;
  assert.ok(foe.parts.legs > 0 && foe.parts.legs < 1 && !foe.shed);
});

// ---------- bosses hit harder as the game goes on ----------
check('a mutant boss hits harder than a first one, and the last boss as hard as a player', () => {
  const [mutant] = builds('mammoth', 'camel');
  assert.ok(mutant !== undefined);
  close(share(born(purebred('mammoth'))), 0.85);
  close(share(born(mutant)), 0.9);
  for (const id of AREA_IDS) close(share(born(lastBossOf(id))), 1);
});

// ---------- the reaper ----------
const reaping = (secret: Creature['secret'], charge: number): { readonly chance: number; readonly force: number } => {
  const { you, foe } = met('dog', 'hare');
  const me = { ...you, creature: { ...you.creature, secret } };
  me.charge.bite = charge;
  me.status.blind = 1;
  foe.mods.dodge = 8;
  const bite = moveAt(me, 'bite');
  assert.ok(bite !== null);
  return { chance: chanceOf(me, foe, 'bite', bite), force: strength(me, foe, 'bite', bite) };
};
check('a full charge of a reaper never misses and hits 15% harder; one charge less does neither', () => {
  const [ripe, early] = [reaping('reaper', RULES.full), reaping('reaper', RULES.full - 1)];
  const [plain, short] = [reaping(null, RULES.full), reaping(null, RULES.full - 1)];
  assert.deepEqual([ripe.chance, early.chance], [1, short.chance]);
  assert.ok(plain.chance < 1 && short.chance < 1);
  close((ripe.force / early.force) / (plain.force / short.force), 1.15);
});
