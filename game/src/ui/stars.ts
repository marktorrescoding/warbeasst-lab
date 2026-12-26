import type { Genome } from '../rules/creature.ts';
import { secretOf } from '../rules/crossing.ts';
import { PARTS } from '../rules/moves.ts';
import { secret, SECRET_IDS } from '../rules/secrets.ts';
import type { SecretId } from '../rules/secrets.ts';
import { area, AREA_IDS, species, STARTERS } from '../rules/species.ts';
import type { SpeciesId } from '../rules/species.ts';

// Beating the game gives a star, for good (Nick, 23 December 2026). Whoever has one can be chosen in every life from then on.
const STARS = ['gold', 'mutated', 'rainbow'] as const;
export type Star = (typeof STARS)[number];
export type Starred = { readonly id: SpeciesId | SecretId; readonly star: Star };
const EVERYONE: readonly SpeciesId[] = [STARTERS, ...AREA_IDS.map((id) => area(id).prey), AREA_IDS.map((id) => area(id).boss)].flat();

// Who gets which star. All three cases stand here and nowhere else, so that another reading is a change to these lines.
export const starsFor = (genome: Genome): readonly Starred[] => {
  const [hidden, parents] = [secretOf(genome), [...new Set(PARTS.map((part) => genome[part]))]];
  if (hidden !== null) return [{ id: hidden, star: 'rainbow' }]; // a special cross: the cross itself
  if (parents.length > 1) return parents.map((id) => ({ id, star: 'mutated' })); // any other cross: everybody in it
  return parents.map((id) => ({ id, star: 'gold' })); // one animal
};
export const withStars = (old: readonly Starred[], more: readonly Starred[]): readonly Starred[] => [...old, ...more.filter(({ id, star }) => !old.some((each) => each.id === id && each.star === star))];
// A special cross needs both its parents, so its star keeps those.
export const unlockedBy = (stars: readonly Starred[]): readonly SpeciesId[] => [...new Set(stars.flatMap(({ id }) => [...EVERYONE.filter((each) => each === id), ...SECRET_IDS.filter((each) => each === id).flatMap((each) => secret(each).pair)]))];
export const starsOf = (stars: readonly Starred[], id: Starred['id']): readonly Star[] => STARS.filter((star) => stars.some((each) => each.id === id && each.star === star));

// As text in a save: wolf.gold
export const packStars = (stars: readonly Starred[]): readonly string[] => stars.map(({ id, star }) => `${id}.${star}`);
export const starsFrom = (texts: readonly string[]): readonly Starred[] => texts.flatMap((text) => {
  const [name, kind] = text.split('.');
  return [...EVERYONE, ...SECRET_IDS].filter((id) => id === name).flatMap((id) => STARS.filter((star) => star === kind).map((star) => ({ id, star })));
});

const nameOf = (id: Starred['id']): string => SECRET_IDS.filter((each) => each === id).map((each) => secret(each).name)[0] ?? EVERYONE.filter((each) => each === id).map((each) => species(each).name)[0] ?? id;
// What the last page of a win says about it.
export const given = (genome: Genome): string => {
  const stars = starsFor(genome);
  const names = stars.map(({ id }) => nameOf(id));
  const [star = 'gold'] = stars.map((each) => each.star);
  return `${[names.slice(0, -1).join(', '), names.at(-1) ?? ''].filter((words) => words !== '').join(' and ')} ${names.length > 1 ? 'have' : 'has'} a ${star} star`;
};
// Read aloud after a name.
export const spokenStars = (stars: readonly Star[]): string => stars.map((star) => `, ${star} star`).join('');
