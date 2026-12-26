import assert from 'node:assert/strict';
import { RULES } from '../src/rules/balance.ts';
import { born, purebred } from '../src/rules/creature.ts';
import { fighter } from '../src/rules/fight.ts';
import type { Fighter } from '../src/rules/fight.ts';
import { BASICS, mutation, MUTATION_IDS, STATUSES } from '../src/rules/moves.ts';
import { secret, SECRET_IDS } from '../src/rules/secrets.ts';
import type { SecretId } from '../src/rules/secrets.ts';
import { area, AREA_IDS, species, STARTERS, STATS } from '../src/rules/species.ts';
import type { SpeciesId } from '../src/rules/species.ts';
import { DOT } from '../src/ui/dots.ts';
import { roleFor, wideIn } from '../src/ui/glyphs.ts';
import { hintFor } from '../src/ui/facts.ts';
import { linesIn } from '../src/ui/pen.ts';
import { tagsOf } from '../src/ui/tags.ts';
import { check } from './arena.ts';

// ---------- a text that changes a stat says by how much ----------
const signed = (by: number): string => (by > 0 ? `+${by}` : String(by));
const statsIn = (text: string): string[] => [...text.matchAll(/[+-][\d.]+ (?:health|attack|defense|speed|dodge|senses)\b/g)].map(([found]) => found);
const changes = (by: Readonly<Partial<Record<(typeof STATS)[number], number>>> = {}): string[] => STATS.flatMap((stat) => (by[stat] === undefined ? [] : [`${signed(by[stat])} ${stat}`]));
check('every mutation names each stat it changes with the exact number, and no other', () => {
  for (const id of MUTATION_IDS) assert.deepEqual(statsIn(mutation(id).text).toSorted(), changes(mutation(id).stats).toSorted(), id);
  assert.ok(mutation('third').text.includes(`+${Math.round(RULES.insight * 100)}% critical`));
});
check('an ability that lifts your own stats says by how much', () => {
  const { special } = species('gorilla');
  assert.ok(special.kind === 'move');
  assert.deepEqual(statsIn(special.text), changes(special.move.lift));
});
check('no text says more or less of a stat without a number', () => {
  const animals = [...STARTERS, ...AREA_IDS.flatMap((id) => area(id).prey), ...AREA_IDS.map((id) => area(id).boss)];
  const texts = [...MUTATION_IDS.map((id) => mutation(id).text), ...animals.map((id) => species(id).special.text), ...SECRET_IDS.map((id) => secret(id).text)];
  for (const text of texts) assert.doesNotMatch(text, /\b(?:more|less|higher|lower) (?:health|attack|defense|speed|dodge|senses)\b(?! than)/, text);
});
const EVERYONE: readonly SpeciesId[] = [...STARTERS, ...AREA_IDS.flatMap((id) => area(id).prey), ...AREA_IDS.map((id) => area(id).boss)];
const duelist = (id: SpeciesId): Fighter => fighter(born(purebred(id)), 'player');
// ---------- an ability with a number in the rules says the number ----------
const share = (part: number): string => `${Math.round(part * 100)}%`;
const health = (part: number): string => `${Math.round(part * 100)} health`;
const moveOf = (id: SpeciesId) => { const { special } = species(id); assert.ok(special.kind === 'move'); return special.move; };
const perksOf = (id: SpeciesId) => { const { special } = species(id); assert.ok(special.kind === 'trait'); return special.perks; };
const { sore, outrun } = RULES;
const ANIMALS: Readonly<Partial<Record<SpeciesId, readonly string[]>>> = {
  horse: [`${share(RULES.bolt)} more damage`], goat: [`+${perksOf('goat').feast ?? 0} DNA`], pig: [`${health(RULES.lick + (perksOf('pig').lick ?? 0))} instead of ${RULES.lick * 100}`],
  wolf: [moveOf('wolf').maim === 1 ? 'twice as fast' : '', `${moveOf('wolf').sap?.speed ?? 0} speed`], porcupine: [`loses ${health(RULES.quills)}`], boar: [`up to ${share(moveOf('boar').opening ?? 0)} more damage`],
  cougar: [`adds ${share(RULES.patience)} damage`, `up to ${share(RULES.patience * RULES.patient)}`], bison: [`up to ${share(moveOf('bison').healthy ?? 0)} more damage`],
  tiger: [`${share(RULES.ambush)} more damage`], anteater: [`heals ${health(RULES.snack)}`], hyena: [`${share(moveOf('hyena').easy ?? 0)} more damage`],
  daeodon: [moveOf('daeodon').maim === 1 ? 'twice as fast' : '', `${share((moveOf('daeodon').peak?.power ?? 0) / moveOf('daeodon').power - 1)} more damage at full charge`],
  cheetah: [`drops ${share(outrun.step)}`, `up to ${share(outrun.most)}`], wolverine: sore.below.map((below, i) => `${share(sore.step * (i + 1))} ${i === 0 ? 'more damage ' : ''}below ${below * 100}`),
  hare: [`drops ${share(RULES.elusive)}`, RULES.zigzag * (perksOf('hare').zigzag ?? 0) >= RULES.full - 1 ? 'fully charges' : ''], camel: [`heals ${health(RULES.hump)}`],
  hippo: [`${share(moveOf('hippo').feeds ?? 0)} of the damage`], sable: [`${share(RULES.underdog)} more damage`],
};
const CROSSES: Readonly<Partial<Record<SecretId, readonly string[]>>> = {
  zen: [`by ${health(RULES.zen)}`], bone: [`heals ${health(RULES.boneMeal)}`], minotaur: [`costs ${share(RULES.blood)} health`], fortress: [`only ${RULES.fortress} charge`], reaper: [`${share(RULES.reaper)} more damage`], evergreen: [['halfway'][Math.round(RULES.regrow * 2) - 1] ?? '', `heals ${health(RULES.sap)}`],
  devil: [`for ${RULES.horned} turn`], ego: [`${share(RULES.ego)} more damage`, `above ${share(RULES.humbled)} health`], highhorse: [`${share(RULES.stilts)} more damage`],
  hogzilla: [`+${RULES.hog} health, then +${RULES.hog} attack`], awakening: [`${share(RULES.rude - 1)} more damage`], stampede: [`adds ${share(RULES.herd)} damage`],
};
const says = (text: string, words: readonly string[] = []): number => {
  for (const each of words) assert.ok(each !== '' && text.includes(each), `${text}: ${each}`);
  return words.length;
};
check('every ability with a number in the rules says that number', () => {
  const said = [...EVERYONE.map((id) => says(species(id).special.text, ANIMALS[id])), ...SECRET_IDS.map((id) => says(secret(id).text, CROSSES[id]))];
  assert.equal(said.filter((many) => many > 0).length, Object.keys(ANIMALS).length + Object.keys(CROSSES).length);
});
check('no ability, move or label only says harder, stronger, more, fast or a little', () => {
  const vague = /\b(?:harder|stronger|a little|small part|thicker)\b|(?<!twice as )\bfast\b|(?<!\d% )\bmore\b(?! than \d)/;
  for (const text of [...EVERYONE.map((id) => species(id).special.text), ...SECRET_IDS.map((id) => secret(id).text)]) assert.doesNotMatch(text, vague, text);
  const [you, foe] = [duelist('gorilla'), duelist('dog')];
  for (const status of STATUSES) you.status[status] = 2;
  for (const { hint } of tagsOf(you, 0, foe)) assert.doesNotMatch(hint.replace(/, \d more turns?$/, ''), vague, hint);
  assert.match(hintFor({ you, foe }, 'leg'), new RegExp(`up to ${share(BASICS.punch.finish)} more damage, the less health the enemy has`));
});
check('bleeding and poison say what they take, and bleeding says more when a ghost saber did it', () => {
  const [you, foe] = [duelist('dog'), duelist('wolf')];
  Object.assign(you.status, { bleed: 2, poison: 1 });
  const hints = (): string[] => tagsOf(you, 0, foe).map(({ hint }) => hint);
  assert.deepEqual(hints(), [`bleed: loses ${RULES.bleed * 100} health every turn, for 2 turns`, `poison: loses ${RULES.poison * 100} health every turn`]);
  const saber = { ...foe, creature: { ...foe.creature, secret: 'ghost' as const } };
  assert.match(tagsOf(you, 0, saber)[0]?.hint ?? '', new RegExp(`loses ${RULES.bleed * 100 * (1 + RULES.deep)} health`));
});
const width = (words: string): number => wideIn(roleFor(0.79), words) * DOT;
check('the text of a mutation fits its button in two lines at full size', () => {
  for (const id of MUTATION_IDS) for (const line of linesIn(mutation(id).text, 78, width)) assert.ok(width(line) <= 78, `${id}: ${line} is ${width(line)} wide`);
});
