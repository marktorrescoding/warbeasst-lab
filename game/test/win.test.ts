import assert from 'node:assert/strict';
import { born, purebred } from '../src/rules/creature.ts';
import type { Game } from '../src/rules/game.ts';
import { bossesOf, lastBossOf } from '../src/rules/pack.ts';
import { area, AREA_IDS } from '../src/rules/species.ts';
import { endingOf, isShowing, noiseOfEnding, older, resumed, skipped, slams } from '../src/ui/ending.ts';
import type { Ending } from '../src/ui/ending.ts';
import { newsOf } from '../src/ui/news.ts';
import { UNDECIDED } from '../src/ui/page.ts';
import type { Page, Showing } from '../src/ui/page.ts';
import { pageFor } from '../src/ui/pages.ts';
import { tuneOn } from '../src/ui/tunes.ts';
import { bossAt, momentOf, placesOf, winPage } from '../src/ui/win.ts';
import type { Win } from '../src/ui/win.ts';
import { at, check, choose, finish, hunting, setPicksAside } from './arena.ts';

setPicksAside();

const STILL: Showing = { tick: 0, dots: 3, calm: false, doing: null, flash: null, caption: '' };
const lastFight = (): Game => {
  const ready = hunting(1, 'pig');
  const scene = at(ready, 'fight');
  for (const id of AREA_IDS) scene.run.beaten[id] = id === scene.hunt.area ? 1 : 2;
  scene.run.bosses.push(...AREA_IDS.map((id) => purebred(area(id).boss)), ...AREA_IDS.slice(1).map((id) => Object.assign(purebred(area(id).boss), { legs: 'dog' })));
  scene.hunt.step = 3;
  Object.assign(scene.fight.foe, { creature: born(lastBossOf(scene.hunt.area)) });
  Object.assign(scene.fight.you, { creature: born(purebred('bull'), 0, ['saw', 'whip']) });
  return ready;
};
const before = lastFight();
const after = finish(before);
const winIn = (ending: Ending | null): Win => {
  if (ending === null || !('win' in ending)) throw new Error('nobody won');
  return ending.win;
};
const started = (): Ending => ({ win: winIn(endingOf(before, after, false)) });
// Every picture of it until it is over, and a few more.
const film: Ending[] = [];
for (let now: Ending | null = started(); now !== null && film.length < 100; now = older(now)) film.push(now);
const pressable = ({ widgets }: Page): string[] => widgets.flatMap((widget) => ('press' in widget && widget.press !== null ? [widget.label] : []));

check('only beating the last boss of all starts the win screen, and it stays where you won', () => {
  assert.match(winIn(started()).where.scene, new RegExp(`^mutated ${at(before, 'fight').hunt.area}$`));
  assert.equal(endingOf(hunting(1, 'dog'), finish(hunting(1, 'dog')), false), null);
});
check('twelve beats light twelve icons, each quicker than the last, in about six seconds', () => {
  const beats = film.flatMap((each, i) => (noiseOfEnding(each).some(({ voice, pitch }) => voice === 'beat' && pitch === 1) ? [i] : []));
  assert.equal(beats.length, 12);
  assert.deepEqual(beats.map((frame) => momentOf(frame).lit), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const gaps = beats.slice(1).map((frame, i) => frame - (beats[i] ?? 0));
  assert.deepEqual(gaps, gaps.toSorted((a, b) => b - a));
  const length = film.filter(isShowing).length / 12;
  assert.ok(length > 5 && length < 7.5, `${length} seconds`);
});
check('every boss is seen once in each round, behind your animal, and never when it calls', () => {
  const seen = film.map((each) => winPage(winIn(each), STILL).beasts);
  const bosses = [...new Set(seen.filter((beasts) => beasts.length === 2).map(([shape]) => `${shape?.creature.genome.body} ${shape?.creature.mutations.length}`))];
  assert.equal(bosses.length, 12);
  assert.ok(seen.every((beasts) => beasts.at(-1)?.creature.genome.body === 'bull' && beasts.at(-1)?.shade === null));
  assert.equal(seen[film.findIndex(slams)]?.length, 1);
});
check('the light comes back once, with the word, the call and the fanfare', () => {
  assert.equal(film.filter(slams).length, 1);
  const landed = film.findIndex(slams);
  assert.deepEqual([momentOf(landed - 1).dark, momentOf(landed).dark], [1, 0]);
  const voices = film.flatMap((each) => noiseOfEnding(each).map(({ voice }) => voice)).filter((voice) => voice !== 'beat');
  assert.deepEqual(voices, ['bellow', 'apex']);
});
check('a press skips to the last picture and does not press Again as well', () => {
  assert.deepEqual(pressable(winPage(winIn(started()), STILL)), ['go on']);
  const end = skipped(started());
  assert.ok(!isShowing(end));
  assert.deepEqual(pressable(winPage(winIn(end), STILL)), []);
  const later = [1, 2, 3, 4, 5].reduce((now) => older(now), end);
  assert.deepEqual(pressable(winPage(winIn(later), STILL)), ['again']);
  assert.deepEqual(skipped(later), later);
});
check('after a win only what lasts is told, not what the last kill taught', () => {
  assert.ok(newsOf(before, after).every(({ kind }) => kind === 'words'));
});
check('with less motion it is over at once', () => {
  const ending = endingOf(before, after, true);
  assert.ok(!isShowing(ending) && !slams(ending));
  assert.deepEqual(noiseOfEnding(ending), []);
});
check('it is silent until it is over, then the place plays its own tune softly', () => {
  const heard = (ending: Ending | null) => tuneOn({ scene: after.scene, home: 'den', ending, asking: false, meal: null });
  assert.equal(heard(started()), null);
  const tune = heard(skipped(started()));
  assert.match(tune?.file ?? '', /mutated-[a-z]+\.mp3$/);
  assert.ok((tune?.loud ?? 1) < 1);
  assert.match(heard(resumed(after, 'den'))?.file ?? '', /wild-delta/); // after a reload nobody knows where it was
});
check('after a reload the last picture is there, at home, and Again works', () => {
  const page = pageFor(after, UNDECIDED, { ...STILL, home: 'den' });
  assert.deepEqual([page.scene, pressable(page)], ['den', ['again']]);
  assert.ok(page.widgets.some((widget) => widget.kind === 'card' && widget.title === 'again' && widget.cover === 'restart')); // the egg
  assert.match(page.alt, /^Apex\. your longhorn beat everything\. saw teeth - whip tail\. longhorn has a gold star$/);
  assert.ok(!isShowing(resumed(after, 'den')));
  assert.equal(resumed(before, 'den'), null);
  assert.equal(choose(after, ({ do: verb }) => verb === 'again').scene.at, 'lab');
});
check('the twelve shadows are the bosses you really beat, the very last one included', () => {
  const { scene } = winIn(started());
  const { run, fight } = at(before, 'fight');
  const beaten = [...run.bosses, fight.foe.creature.genome];
  assert.equal(beaten.length, 12);
  assert.deepEqual(beaten.map((_, i) => bossAt(i, scene)?.genome), beaten);
  assert.equal(bossAt(12, scene), null);
});
check('the sign that lights up is where that boss was beaten, whatever order you went in', () => {
  const { scene } = winIn(started());
  assert.equal(placesOf(scene).length, 12);
  assert.equal(placesOf(scene).at(-1), at(before, 'fight').hunt.area);
  for (const id of AREA_IDS) for (const genome of [purebred(area(id).boss), lastBossOf(id), ...bossesOf(id).flat()]) assert.deepEqual(placesOf({ ...scene, bosses: [genome] }), [id]);
});
