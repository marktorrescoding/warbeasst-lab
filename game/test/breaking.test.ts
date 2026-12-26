import assert from 'node:assert/strict';
import { RULES } from '../src/rules/balance.ts';
import { born, purebred, statOf } from '../src/rules/creature.ts';
import { fighter } from '../src/rules/fight.ts';
import { scheme } from '../src/rules/mind.ts';
import type { MoveId, Part } from '../src/rules/moves.ts';
import { check, evenly, landed, SEEDS } from './arena.ts';

// What a hurt part costs, what a broken one does, and whether the enemies know.
const strikeWith = (move: MoveId, parts: Partial<Record<Part, number>>): number => landed({ you: 'wolf', foe: 'mammoth', move, prepare: ({ you }) => { Object.assign(you.parts, parts); } }).yours.damage; // even on broken legs it goes before a mammoth calls
const close = (actual: number, expected: number): void => { assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`); };
check('an attack made with a part that is only hurt is as strong as ever', evenly(() => {
  assert.equal(strikeWith('bite', { head: 0.01 }), strikeWith('bite', {}));
  assert.equal(strikeWith('leg', { legs: 0.01 }), strikeWith('leg', {}));
}));
check('an attack made with a broken part does exactly half: a bite, a kick and a special attack', evenly(() => {
  close(strikeWith('bite', { head: 0 }) / strikeWith('bite', {}), RULES.broken);
  close(strikeWith('leg', { legs: 0 }) / strikeWith('leg', {}), RULES.broken);
  close(strikeWith('special', { head: 0 }) / strikeWith('special', {}), RULES.broken);
}));
check('the other attacks feel only the attack that a broken head has lost', evenly(() => {
  const attack = statOf(born(purebred('wolf')), 'attack');
  for (const move of ['leg', 'body'] as const) close(strikeWith(move, { head: 0 }) / strikeWith(move, {}), (RULES.base + RULES.broken * attack) / (RULES.base + attack));
}));
const aimsWhen = (hp: number, head: number): Set<string> => new Set(SEEDS.map((seed) => {
  const [you, foe] = [fighter(born(purebred('grizzly')), 'player'), fighter(born(purebred('mammoth')), 'boss')];
  Object.assign(you, { hp, parts: { head, body: 1, legs: 1, tail: 1 } });
  you.charge.bite = RULES.full;
  return scheme({ seed }, foe, you).aim;
}));
check('a cunning enemy aims at a part only if breaking it pays before the fight is over', () => {
  assert.ok(aimsWhen(1, 0.1).has('head'));
  assert.deepEqual([...aimsWhen(0.4, 1)], ['body']);
});
