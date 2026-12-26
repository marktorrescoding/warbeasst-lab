import assert from 'node:assert/strict';
import { born, purebred } from '../src/rules/creature.ts';
import type { Genome } from '../src/rules/creature.ts';
import { secretOf } from '../src/rules/crossing.ts';
import { newGame, options } from '../src/rules/game.ts';
import type { Action, Game } from '../src/rules/game.ts';
import { lastBossOf } from '../src/rules/pack.ts';
import { secret, SECRET_IDS } from '../src/rules/secrets.ts';
import { AREA_IDS, STARTERS } from '../src/rules/species.ts';
import type { SpeciesId } from '../src/rules/species.ts';
import { join } from '../src/ui/join.ts';
import { UNDECIDED } from '../src/ui/page.ts';
import type { Page, Showing } from '../src/ui/page.ts';
import { pageFor } from '../src/ui/pages.ts';
import { NO_RECORDS, tally } from '../src/ui/records.ts';
import type { Records } from '../src/ui/records.ts';
import { NOTHING, onward, placeOf, read, relive, savedAfter, write } from '../src/ui/save.ts';
import type { Saved } from '../src/ui/save.ts';
import { widthOf } from '../src/ui/starry.ts';
import { given, packStars, spokenStars, starsFor, starsFrom, starsOf, unlockedBy, withStars } from '../src/ui/stars.ts';
import { at, check, finish, hunting, setPicksAside } from './arena.ts';

setPicksAside();
const STILL: Showing = { tick: 0, dots: 1, doing: null, flash: null, caption: '', calm: false };
const CROSS: Genome = { ...purebred('wolf'), body: 'boar', legs: 'bison', tail: 'bison' };
const DOGWOLF: Genome = { ...purebred('dog'), body: 'wolf', tail: 'wolf' };

check('one animal gets gold, everybody in a cross a mutated star, a special cross a rainbow star of its own', () => {
  assert.deepEqual([secretOf(CROSS), secretOf(DOGWOLF)], [null, 'dogwolf']);
  assert.deepEqual(packStars(starsFor(purebred('bison'))), ['bison.gold']);
  assert.deepEqual(packStars(starsFor(CROSS)).toSorted(), ['bison.mutated', 'boar.mutated', 'wolf.mutated']);
  assert.deepEqual(packStars(starsFor(DOGWOLF)), ['dogwolf.rainbow']);
});
check('a star is won once, and another kind stands beside it', () => {
  const twice = withStars(withStars(starsFor(purebred('wolf')), starsFor(purebred('wolf'))), starsFor(CROSS));
  assert.deepEqual([starsOf(twice, 'wolf'), twice.length], [['gold', 'mutated'], 4]);
  assert.equal(spokenStars(starsOf(twice, 'wolf')), ', gold star, mutated star');
});
check('a star comes back from a save as it was, and what is not one is left out', () => {
  const all = [starsFor(purebred('bison')), starsFor(CROSS), ...SECRET_IDS.map((id) => [{ id, star: 'rainbow' as const }])].flat();
  assert.deepEqual(starsFrom(packStars(all)), all);
  assert.deepEqual(starsFrom(['wolf.silver', 'nobody.gold', '', 'bison', 'bison.gold']), [{ id: 'bison', star: 'gold' }]);
});
check('a star keeps the animal, and a rainbow star both that the cross is made of', () => {
  assert.deepEqual(unlockedBy([{ id: 'bison', star: 'gold' }, { id: 'bison', star: 'mutated' }, { id: 'devil', star: 'rainbow' }]), ['bison', ...secret('devil').pair]);
});

// The last fight of a whole game, about to be won by this animal.
const lastFight = (genome: Genome): Game => {
  const ready = hunting(1, 'pig');
  const { run, hunt, fight } = at(ready, 'fight');
  for (const id of AREA_IDS) run.beaten[id] = id === hunt.area ? 1 : 2;
  hunt.step = 3;
  Object.assign(fight.foe, { creature: born(lastBossOf(hunt.area)) });
  Object.assign(fight.you, { creature: born(genome, 0, ['saw']) });
  return ready;
};
const after = (genome: Genome): { readonly game: Game; readonly records: Records } => {
  const before = lastFight(genome);
  const game = finish(before);
  return { game, records: tally(NO_RECORDS, before, game) };
};
check('beating the last boss gives it, whatever it has grown, and nothing else does', () => {
  for (const [genome, stars] of [[purebred('bison'), ['bison.gold']], [DOGWOLF, ['dogwolf.rainbow']]] as const) assert.deepEqual(packStars(after(genome).records.stars), stars);
  const early = hunting(1, 'pig');
  assert.deepEqual(tally(NO_RECORDS, early, finish(early)).stars, []);
});
type Now = { readonly game: Game; readonly records: Records };
// A life as a dog that only does the first thing there is, until it dies. Kept and tallied as the page does it.
const dogsLife = (from: Saved): { readonly saved: Saved; readonly now: Now } => {
  let saved = from;
  let now: Now = relive(from);
  for (let i = 0; i < 400 && (i === 0 || now.game.scene.at !== 'lab'); i++) {
    const action: Action | undefined = options(now.game).find((each) => i > 0 || (each.do === 'born' && each.genome.body === 'dog'));
    assert.ok(action !== undefined);
    const game = onward(now.game, action, [], now.records);
    const records = tally(now.records, now.game, game);
    saved = savedAfter(saved, placeOf(now.game, action), game, records);
    now = { game, records };
  }
  return { saved, now };
};
const parentsIn = (game: Game): readonly SpeciesId[] => at(game, 'lab').parents;
check('from then on it can be chosen in every life, also after one that beat nobody', () => {
  const { game, records } = after(purebred('bison'));
  const next = onward(game, { do: 'again' }, [], records);
  assert.ok(parentsIn(next).includes('bison') && !parentsIn(onward(game, { do: 'again' })).includes('bison'));
  const first: Saved = { seed: 4, before: { ...NOTHING, records }, picks: [] };
  assert.deepEqual(parentsIn(relive(first).game), [...STARTERS, 'bison']);
  const { saved, now } = dogsLife(first);
  assert.ok(parentsIn(now.game).includes('bison'));
  const text = write(saved, now.game, now.records);
  const again = relive(read(text) ?? saved);
  assert.deepEqual([again.game.scene, again.records], [now.game.scene, now.records]); // played back, it is the same
  const changed = read(text.replace(/^(\d+)-\d+/, '$1-12345'));
  assert.ok(changed !== null && parentsIn(relive(changed).game).includes('bison')); // and new rules take none away
});
check('a win from before there were stars gets its star', () => {
  const best = { genome: purebred('bison'), mutations: [], areas: 12 };
  const starred = (areas: number): readonly string[] => {
    const text = write({ seed: 1, before: { ...NOTHING, records: { ...NO_RECORDS, wins: 1, best: { ...best, areas } } }, picks: [] }, newGame(1));
    return packStars(relive(read(text) ?? { seed: 0, before: NOTHING, picks: [] }).records.stars);
  };
  assert.deepEqual([starred(12), starred(11)], [['bison.gold'], []]);
});
const starredSave = (seed: number, id: SpeciesId): string => {
  const { game, records } = relive({ seed, before: { ...NOTHING, records: { ...NO_RECORDS, lives: 1, stars: starsFor(purebred(id)) } }, picks: [] });
  return write({ seed, before: { ...NOTHING, records }, picks: [] }, game, records);
};
check('two computers that come together keep the stars of both', () => {
  const { records, game } = relive(read(join(starredSave(1, 'bison'), starredSave(2, 'boar'), null).save) ?? { seed: 0, before: NOTHING, picks: [] });
  assert.deepEqual([packStars(records.stars).toSorted(), parentsIn(game).includes('bison') && parentsIn(game).includes('boar')], [['bison.gold', 'boar.gold'], true]);
});

const chipsOn = ({ widgets }: Page): readonly (readonly [string, readonly string[], string])[] => widgets.flatMap((widget) => (widget.kind === 'chip' ? [[widget.title, widget.stars, widget.label] as const] : []));
check('stars stand beside the name wherever an animal is chosen, and are read aloud', () => {
  const stars = [...starsFor(purebred('dog')), ...starsFor(CROSS), ...starsFor(DOGWOLF)];
  const lab = newGame(1);
  const [start, cross, book] = [pageFor(lab, UNDECIDED, { ...STILL, stars }), pageFor({ ...lab, mixing: true }, { ...UNDECIDED, lab: true, pod: 0 }, { ...STILL, stars }), [1, 2, 3, 4, 5, 6].map((bragging) => pageFor(lab, { ...UNDECIDED, bragging }, { ...STILL, stars }))];
  for (const page of [start, cross]) assert.deepEqual(chipsOn(page).filter(([, has]) => has.length > 0), [['dog', ['gold'], 'dog, gold star']]);
  assert.deepEqual(book.flatMap((page) => chipsOn(page)).filter(([, has]) => has.length > 0).map(([, has]) => has), [['rainbow']]);
  assert.deepEqual(chipsOn(pageFor(lab, UNDECIDED, STILL)).filter(([, has]) => has.length > 0), []);
  assert.ok(widthOf(3) < 30);
});
check('the win screen says who has it', () => {
  assert.deepEqual([given(purebred('bison')), given(DOGWOLF)], ['bison has a gold star', 'dogwolf has a rainbow star']);
  assert.match(given(CROSS), /^\w+, \w+ and \w+ have a mutated star$/);
});
