import { ACHIEVEMENT_IDS } from '../rules/achievements.ts';
import type { AchievementId } from '../rules/achievements.ts';
import { RULES } from '../rules/balance.ts';
import { mixesOf } from '../rules/crossing.ts';
import { act, newGame, options } from '../rules/game.ts';
import type { Action, Game } from '../rules/game.ts';
import { BASICS, CALLS, GUARD, mutation, MUTATION_IDS, PARTS } from '../rules/moves.ts';
import { lastBossOf } from '../rules/pack.ts';
import { secret, SECRET_IDS } from '../rules/secrets.ts';
import { area, AREA_IDS, species, STARTERS } from '../rules/species.ts';
import type { SpeciesId } from '../rules/species.ts';
import { cutShort, EVERY_AREA, givenUp, NO_RECORDS, tally } from './records.ts';
import type { Best, Records } from './records.ts';
import { packStars, starsFor, starsFrom, unlockedBy, withStars } from './stars.ts';

// A save is a seed, which option was picked each time, and what had been earned for good before and after. Loading plays the picks back.
// Played back under other rules they would tell another story, so then the run is dropped, and only what was earned and your last body are kept.
// `beaten`: the animals the next life can start as, besides the starters. In the middle of a life that is also every animal this life could have started as: only dying gives those up, never new rules.
export type Earned = Pick<Game, 'mixing' | 'found' | 'grave'> & { readonly beaten: readonly SpeciesId[]; readonly records: Records };
// `gift`: animals that came from another computer in the middle of a life. They wait for the next one, which may start as them.
export type Saved = { readonly seed: number; readonly before: Earned; readonly picks: readonly number[]; readonly gift?: readonly SpeciesId[] };
export const NOTHING: Earned = { mixing: false, found: [], grave: null, beaten: [], records: NO_RECORDS };
type Won = Pick<Game, 'mixing' | 'found' | 'grave' | 'scene'>;
const beatenIn = ({ scene }: Pick<Game, 'scene'>): readonly SpeciesId[] => {
  if (scene.at === 'lab' || scene.at === 'won') return scene.parents.filter((id) => !STARTERS.includes(id));
  return scene.run.trophies;
};
// The animals this life could start as, besides the starters. The game itself forgets them once the life begins, so they are carried along.
export const poolAfter = (pool: readonly SpeciesId[], { scene }: Pick<Game, 'scene'>): readonly SpeciesId[] => (scene.at === 'lab' ? beatenIn({ scene }) : pool);
export const together = (...lists: readonly (readonly SpeciesId[])[]): readonly SpeciesId[] => [...new Set(lists.flat())];
export const isOver = ({ scene }: Pick<Game, 'scene'>): boolean => scene.at === 'lab' || scene.at === 'won';
export const earnedIn = (game: Won, records: Records): Earned => ({ mixing: game.mixing, found: game.found, grave: game.grave, beaten: beatenIn(game), records });

// Changing any number in the rules changes this by itself, and rewording a text does not. Raise FORMAT when the rules' code changes what a pick does.
const FORMAT = 21;
const EVERYONE = [...STARTERS, ...AREA_IDS.flatMap((id) => [...area(id).prey, area(id).boss])];
const EVERY_RULE: readonly unknown[] = [RULES, BASICS, CALLS, GUARD, EVERYONE.map(species), MUTATION_IDS.map(mutation), SECRET_IDS.map(secret), AREA_IDS.map(area), mixesOf(['dog', 'cat']), AREA_IDS.map(lastBossOf)]; // the last two: a pick is a place in a list, so the order of the crosses counts too
export const stampOf = (rules: readonly unknown[]): string => {
  const numbers = JSON.stringify(rules, (key, value: unknown) => (key === 'text' ? undefined : value));
  let sum = 7;
  for (let i = 0; i < numbers.length; i++) sum = (sum * 31 + numbers.charCodeAt(i)) % 4294967291;
  return `${FORMAT}-${sum}`;
};
const STAMP = stampOf(EVERY_RULE);
const GENES = [...PARTS, 'senses', 'special'] as const;
const NAMELESS = '6'; // saves from before players had names

// The records, in four pieces: how many and which stars, who killed you, how far the best run came, and what it was.
const packRecords = ({ lives, fights, wins, best, killers, stars }: Records): string => [
  [lives, fights, wins, ...packStars(stars)].join(','), killers.map(({ id, times }) => `${id}.${times}`).join(','),
  ...(best === null ? [] : [best.areas, packAnimal(best)]),
].join('/');
const count = (text = ''): number => (/^\d{1,9}$/.test(text) ? Number(text) : 0);
const animalsIn = (texts: readonly string[]): SpeciesId[] => texts.flatMap((text) => EVERYONE.filter((id) => id === text));
// An animal: what each part of it is, and then its mutations.
const packAnimal = ({ genome, mutations }: Pick<Best, 'genome' | 'mutations'>): string => [...GENES.map((gene) => genome[gene]), ...mutations].join(',');
const animalFrom = (text = ''): Pick<Best, 'genome' | 'mutations'> | null => {
  const names = text.split(',');
  const [head, body, legs, tail, senses, special] = animalsIn(names.slice(0, GENES.length));
  if (head === undefined || body === undefined || legs === undefined || tail === undefined || senses === undefined || special === undefined) return null;
  return { genome: { head, body, legs, tail, senses, special }, mutations: names.slice(GENES.length).flatMap((name) => MUTATION_IDS.filter((id) => id === name)) };
};
const bestFrom = (areas: string | undefined, text?: string): Best | null => {
  const animal = animalFrom(text);
  return areas === undefined || animal === null ? null : { areas: count(areas), ...animal };
};
// Your last body: where it lies, what killed it, what it was and what was broken. A save from before bodies were kept has none.
const packGrave = (grave: Game['grave']): string =>
  (grave === null ? '' : `|${[grave.area, grave.step, grave.killer, grave.secret ?? '', packAnimal(grave), grave.broken.join(',')].join('/')}`);
const graveFrom = (text = ''): Game['grave'] => {
  const [place, step, by = '', hidden, animal, broken = ''] = text.split('/');
  const [found, id, [killer]] = [animalFrom(animal), AREA_IDS.find((each) => each === place), animalsIn([by])];
  if (found === null || id === undefined || killer === undefined) return null;
  return { area: id, step: count(step), killer, secret: SECRET_IDS.find((each) => each === hidden) ?? null, ...found, broken: broken.split(',').flatMap((name) => PARTS.filter((part) => part === name)) };
};
// A save from before there were records has none of the pieces.
const unpackRecords = ([counts = '', killers = '', areas, best]: readonly string[]): Records => {
  const [lives, fights, wins, ...stars] = counts.split(',');
  const run = bestFrom(areas, best);
  const first = run !== null && run.areas >= EVERY_AREA ? starsFor(run.genome) : []; // a win from before there were stars
  return {
    lives: count(lives), fights: count(fights), wins: count(wins), best: run, stars: withStars(starsFrom(stars), first),
    killers: killers.split(',').flatMap((text) => {
      const [name = '', times] = text.split('.');
      return animalsIn([name]).map((id) => ({ id, times: count(times) }));
    }),
  };
};

// Whoever once beat all six areas in one life has earned Unholy Union, also if that was when it still took a mutant boss.
const hasMutated = ({ best }: Records): boolean => best !== null && best.areas >= AREA_IDS.length;
const pack = ({ mixing, found, grave, beaten, records }: Earned): string => `${[Number(mixing), ...found].join(',')}/${beaten.join(',')}/${packRecords(records)}${packGrave(grave)}`;
export const EMPTY = pack(NOTHING); // of someone who has done nothing yet
const unpack = (text = ''): Earned => {
  const [earned = '', body] = text.split('|');
  const [won = '', animals = '', ...rest] = earned.split('/');
  const [mixing, ...ids] = won.split(',');
  const records = unpackRecords(rest);
  return { mixing: mixing === '1' || hasMutated(records), grave: graveFrom(body), found: ids.flatMap((id): AchievementId[] => ACHIEVEMENT_IDS.filter((known) => known === id)), beaten: animalsIn(animals.split(',')), records };
};

// A pick is a place in the list of what the game offers.
export const placeOf = (game: Game, action: Action): number => options(game).findIndex((each) => JSON.stringify(each) === JSON.stringify(action));

// One step on. A gift is unpacked when the next life begins, and then the save begins there too. And whoever has a star can be chosen again every time.
export const onward = (game: Game, action: Action, gift: Saved['gift'] = [], { stars }: Pick<Records, 'stars'> = NO_RECORDS): Game => {
  const next = act(game, action);
  return next.scene.at === 'lab' && gift.length + stars.length > 0 ? { ...next, scene: { ...next.scene, parents: together(next.scene.parents, gift, unlockedBy(stars)) } } : next;
};
export const LONG = 5000; // moves. After that the next life starts a new save, or it would grow for ever
export const savedAfter = (saved: Saved, place: number, game: Game, records: Records): Saved =>
  ((saved.gift !== undefined || saved.picks.length >= LONG) && game.scene.at === 'lab' ? { seed: game.seed, before: earnedIn(game, records), picks: [] } : { ...saved, picks: [...saved.picks, place] });

const packGift = (before: Earned, gift: readonly SpeciesId[]): string => (gift.length === 0 ? '' : `${before.grave === null ? '|' : ''}|${gift.join(',')}`);
const giftIn = (text = ''): Pick<Saved, 'gift'> => {
  const gift = animalsIn((text.split('|')[2] ?? '').split(','));
  return gift.length === 0 ? {} : { gift };
};
export const write = ({ seed, before, picks, gift = [] }: Saved, game: Won, records = NO_RECORDS, pool: readonly SpeciesId[] = []): string => {
  const now = earnedIn(game, cutShort(records, game.scene));
  return [STAMP, seed, pack(before) + packGift(before, gift), pack(isOver(game) ? now : { ...now, beaten: together(pool, now.beaten, gift) }), ...picks].join(' ');
};
// What is left when the rules have changed. Older saves tell of the animals from before this life only in `before`.
const keptOf = (before: Earned, now: Earned): Earned => ({ ...now, beaten: together(before.beaten, now.beaten) });
export const read = (text: string): Saved | null => {
  const [version = '', seed, ...rest] = text.split(' ');
  const [before, now, ...picks] = rest;
  const saved = (earned: Earned, list: readonly string[]): Saved | null =>
    ([seed, ...list].every((each) => each !== undefined && each !== '' && Number.isInteger(Number(each))) ? { seed: Number(seed), before: earned, picks: list.map(Number) } : null);
  if (version === STAMP) {
    const run = saved(unpack(before), picks);
    return run && { ...run, ...giftIn(before) };
  }
  if (version === NAMELESS) return saved(NOTHING, rest);
  return /^\d+-\d+$/.test(version) ? saved(keptOf(unpack(before), unpack(now)), []) : null;
};
// Everything a save had earned when it was written, whatever becomes of the run in it.
export const earnedOf = (text: string): Earned => {
  const [version = '', , before, now] = text.split(' ');
  if (version === NAMELESS) return NOTHING;
  return version === STAMP ? unpack(now) : keptOf(unpack(before), unpack(now));
};
// The run in this save was played under other rules.
export const isOutdated = (text: string): boolean => /^\d+-\d+ /.test(text) && text.split(' ')[0] !== STAMP;

// Giving up a life: back to the lab with everything earned and every animal beaten. No body is left, for nothing killed it. (P)
export const restart = (game: Won, seed: number, records: Records): Saved => ({ seed, before: { ...earnedIn(game, givenUp(records, game.scene)), grave: null }, picks: [] });

// The records before this seed, and everything counted once more on the way: a pick that is played back cannot count twice.
type Relived = { readonly game: Game; readonly records: Records; readonly pool: readonly SpeciesId[] };
// `seen` is told of every step on the way: what was done, and how things stood after it.
export const relive = ({ seed, before, picks, gift }: Saved, seen?: (action: Action, now: Relived) => void): Relived => {
  let { records, beaten: pool } = before;
  let game: Game = { ...newGame(seed), mixing: before.mixing, found: [...before.found], grave: before.grave, scene: { at: 'lab', parents: together(STARTERS, before.beaten, unlockedBy(before.records.stars)) } };
  for (const index of picks) {
    const action = options(game)[index];
    if (action === undefined) continue;
    const next = onward(game, action, gift, records);
    records = tally(records, game, next);
    pool = poolAfter(pool, next);
    game = next;
    seen?.(action, { game, records, pool });
  }
  return { game, records, pool };
};
export const load = (saved: Saved): Game => relive(saved).game;
