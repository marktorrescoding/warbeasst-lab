import assert from 'node:assert/strict';
import { born, purebred, statOf } from '../src/rules/creature.ts';
import { area, AREA_IDS, STATS } from '../src/rules/species.ts';
import type { Stat } from '../src/rules/species.ts';
import { cornersOf, EDGE, FARTHEST, LABELS, linesOf } from '../src/ui/chart.ts';
import { fightPage } from '../src/ui/duel.ts';
import { UNDECIDED } from '../src/ui/page.ts';
import { at, check, hunting } from './arena.ts';

const NONE: Record<Stat, number> = { health: 0, attack: 0, defense: 0, speed: 0, dodge: 0, senses: 0 };
const dog = born(purebred('dog'));
// The dog with every number pushed to this.
const all = (value: number): number[] => cornersOf({ creature: dog, mods: { ...NONE, ...Object.fromEntries(STATS.map((name) => [name, value - statOf(dog, name)])) } });

check('a 6 lies on the edge of the hexagon, and only what is higher ends over it', () => {
  for (const far of all(6)) assert.ok(Math.abs(far - EDGE) < 1e-9);
  for (const far of all(5)) assert.ok(Math.abs(far - (EDGE * 5) / 6) < 1e-9); // on the line of the five
  for (const far of all(6.5)) assert.ok(far > EDGE);
});
check('no animal is born with a number past the edge', () => {
  for (const id of AREA_IDS.flatMap((each) => area(each).prey.concat(area(each).boss))) for (const far of cornersOf({ creature: born(purebred(id)) })) assert.ok(far <= EDGE + 1e-9, id);
});
check('however high a number goes, its spike stays inside the panel and clear of the names', () => {
  assert.deepEqual(all(30), STATS.map(() => FARTHEST));
  const [top, , , bottom] = LABELS;
  assert.ok(-FARTHEST > top[1] + 5.4 && FARTHEST < bottom[1] + 0.5); // where its letters end, and where they begin
  for (const [i, [x]] of LABELS.entries()) if (x !== 0) assert.ok(Math.abs(Math.sin((i / 6) * Math.PI * 2)) * FARTHEST < Math.abs(x) - 4, String(i));
});
check('what a mutation added is told apart from what it was born with, and what a fight took from both', () => {
  const creature = { ...dog, mutations: ['tendons' as const] };
  const speed = STATS.indexOf('speed');
  const { born: before, grown, now } = linesOf({ creature, mods: { ...NONE, speed: -1 } });
  assert.deepEqual([before[speed], grown[speed], now[speed]], [statOf(dog, 'speed'), statOf(dog, 'speed') + 2, statOf(dog, 'speed') + 1]);
});
check('comparing two animals shows what calls did to both', () => {
  const game = hunting(1, 'dog');
  const scene = at(game, 'fight');
  scene.fight.you.mods.attack = 6;
  scene.fight.foe.mods.speed = -2;
  const { widgets } = fightPage(game, scene, { ...UNDECIDED, compare: true }, { tick: 0, dots: 3, calm: false, doing: null, flash: null, caption: '' });
  const animals = widgets.flatMap((widget) => (widget.kind === 'chart' ? widget.animals : []));
  const { you, foe } = scene.fight;
  assert.deepEqual(animals.map(cornersOf), [you, foe].map(({ creature, mods }) => cornersOf({ creature, mods })));
  assert.ok((cornersOf(animals[0] ?? you)[1] ?? 0) > EDGE);
});
