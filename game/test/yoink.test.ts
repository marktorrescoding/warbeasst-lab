import assert from 'node:assert/strict';
import { born, purebred } from '../src/rules/creature.ts';
import { fighter } from '../src/rules/fight.ts';
import { scheme } from '../src/rules/mind.ts';
import { MOVES } from '../src/rules/moves.ts';
import type { MoveId } from '../src/rules/moves.ts';
import type { SecretId } from '../src/rules/secrets.ts';
import type { SpeciesId } from '../src/rules/species.ts';
import { steal } from '../src/rules/wounds.ts';
import { check, landed, SEEDS } from './arena.ts';
import type { Setup } from './arena.ts';

// What nine tails takes and gets, and how the enemies behave around a stink bomb.
type Charges = Readonly<Partial<Record<MoveId, number>>>;
const robbed = (theirs: Charges, mine: Charges, foeMove: MoveId = 'call') => {
  const setup = (id: SecretId | null): Setup => ({ you: 'cheetah', foe: 'bison', move: 'bite', foeMove, prepare: ({ you, foe }) => { Object.assign(you, { creature: { ...you.creature, secret: id } }); Object.assign(you.charge, mine); Object.assign(foe.charge, theirs); } });
  const [thief, plain] = [landed(setup('ninetails')).fight, landed(setup(null)).fight];
  return (['foe', 'you'] as const).map((side) => MOVES.flatMap((id) => { const by = thief[side].charge[id] - plain[side].charge[id]; return by === 0 ? [] : [`${id} ${by}`]; }));
};
check('nine tails: a clean hit takes a charge from their most charged move and gives it to its own least charged one', () => {
  assert.deepEqual(robbed({ bite: 2, leg: 4, body: 3, special: 1, guard: 3 }, { leg: 4, body: 2, guard: 3, call: 3 }), [['leg -1'], ['body 1']]);
});
check('nine tails: where two are level it picks attacks first, and it never takes the last charge', () => {
  assert.deepEqual(robbed({ bite: 4, leg: 4, body: 1, special: 1, guard: 4 }, { leg: 3, body: 3, guard: 3, call: 3 }), [['bite -1'], ['leg 1']]);
  assert.deepEqual(robbed({ bite: 1, leg: 1, body: 1, special: 1, guard: 1, call: 1 }, { leg: 3 }), [[], []]);
});
check('nine tails: a move the enemy has just used is not worth robbing', () => {
  const me = fighter(born(purebred('dog')), 'player');
  const them = fighter(born(purebred('bison')), 'prey');
  Object.assign(them.charge, { bite: 6, leg: 4, body: 2, special: 1, guard: 3, call: 3 });
  assert.equal(steal(me, them, { mine: 'bite', theirs: 'bite' }).from, 'leg');
});
const aimsAtIt = (id: SecretId | null, hp: number, own: SpeciesId = 'mammoth'): Set<string> => new Set(SEEDS.flatMap((seed) => {
  const [me, them] = [fighter(born(purebred(own)), 'boss'), { ...fighter({ ...born(purebred('dog')), secret: id }, 'player'), hp }];
  const { move, aim } = scheme({ seed }, me, them);
  return ['bite', 'leg', 'body'].includes(move) ? [aim] : [];
}));
check('stink bomb: a cunning enemy keeps off its body, unless the blow would end the fight', () => {
  assert.ok(!aimsAtIt('stink', 0.6).has('body'));
  assert.deepEqual([aimsAtIt('stink', 0.01), aimsAtIt(null, 0.3)], [new Set(['body']), new Set(['body'])]);
});
