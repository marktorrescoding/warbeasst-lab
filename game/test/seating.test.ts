import assert from 'node:assert/strict';
import { born, purebred } from '../src/rules/creature.ts';
import { act, newGame, options } from '../src/rules/game.ts';
import type { Game } from '../src/rules/game.ts';
import { UNDECIDED } from '../src/ui/page.ts';
import { pageFor, SHOWN, whoPage } from '../src/ui/pages.ts';
import { NO_RECORDS } from '../src/ui/records.ts';
import { placeOf } from '../src/ui/save.ts';
import { fresh, names, seatsOf, store, unseat } from '../src/ui/seats.ts';
import { NOBODY, seatedAs, seatedIn } from '../src/ui/seating.ts';
import { paint } from '../src/ui/widgets.ts';
import type { Seated } from '../src/ui/widgets.ts';
import { at, check, finish, hunting, onMap } from './arena.ts';
import { recorder } from './recorder.ts';

// The face and the place behind each name.
const who = (game: Pick<Game, 'scene' | 'grave'>, best: Parameters<typeof seatedIn>[1]['best'] = null) => {
  const { creature, place } = seatedIn(game, { best });
  return [creature?.genome.head ?? null, place];
};
const lab = (grave: Game['grave'] = null): Game => ({ ...newGame(1), grave });
check('in a fight and after it you are where you hunt, and at home where your animal comes from', () => {
  const game = hunting(1, 'horse');
  const { hunt, run } = at(game, 'fight');
  assert.deepEqual([who(game), who(finish(hunting(1, 'horse')))], [['horse', `wild ${hunt.area}`], ['horse', `wild ${hunt.area}`]]);
  Object.assign(run.beaten, { [hunt.area]: 1 });
  assert.deepEqual(who(game), ['horse', `mutated ${hunt.area}`]);
  const lynx = onMap(1, 'dog');
  Object.assign(at(lynx, 'map').self, { creature: born(purebred('lynx')) });
  assert.deepEqual([who(onMap(1, 'dog')), who(lynx)], [['dog', null], ['lynx', 'wild mountains']]);
});
check('between lives it is your last body where it lies, or else your best, or a paw print', () => {
  const grave: Game['grave'] = { area: 'tundra', step: 1, killer: 'wolf', genome: purebred('cat'), secret: null, mutations: [], broken: [] };
  const best = { genome: purebred('lynx'), mutations: [], areas: 2 };
  assert.deepEqual([who(lab(grave), best), who(lab(), best), seatedIn(lab(), NO_RECORDS)], [['cat', 'wild tundra'], ['lynx', 'wild mountains'], NOBODY]);
});
check('a save that cannot be read is nobody, and one that can is read once', () => {
  for (const save of ['', 'nonsense', '19-1 x y', '6 a b']) assert.deepEqual(seatedAs(save), NOBODY, save);
  for (const name of names()) unseat(name);
  const saved = fresh();
  const [first] = options(newGame(saved.seed));
  assert.ok(first);
  store('mo', { saved: { ...saved, picks: [placeOf(newGame(saved.seed), first)] }, game: act(newGame(saved.seed), first), records: NO_RECORDS, pool: [] });
  const { mo } = seatsOf(5);
  assert.ok(mo && mo.creature !== null);
  assert.equal(seatsOf(5)['mo'], mo);
});
check('names are three in a row, below the field, and as many as fit', () => {
  const many = Array.from({ length: 20 }, (_, i) => `p${i}`);
  const chips = whoPage({ names: many, name: 'p3', typed: '' }, { tick: 0, caption: '' }).widgets.flatMap((widget) => (widget.kind === 'chip' ? [widget] : []));
  assert.equal(chips.length, SHOWN);
  assert.ok(chips.every(({ box: [x, y, w, h], seat: seated }) => x >= 110 && x + w <= 476 && y >= 96 && y + h <= 252 && seated === NOBODY));
  assert.equal(new Set(chips.map(({ box }) => box.join())).size, SHOWN);
  assert.deepEqual(chips.filter(({ on }) => on).map(({ title }) => title), ['p3']);
});
const nameOn = (title: string, seated: Seated): number[] => {
  const page = whoPage({ names: [title], name: null, typed: '' }, { tick: 0, caption: '', seats: { [title]: seated } });
  const tag = pageFor(newGame(1), { ...UNDECIDED, desk: 'open' }, { tick: 0, dots: 3, doing: null, flash: null, caption: '', calm: true, player: title, seats: { [title]: seated } });
  return [...page.widgets, ...tag.widgets].flatMap((widget) => {
    if (!('title' in widget) || widget.title !== title) return [];
    const pen = recorder();
    paint(pen, widget);
    const { from, to } = pen.laid.at(-1) ?? { from: 0, to: 0 };
    return [from - widget.box[0], widget.box[0] + widget.box[2] - to];
  });
};
check('a name begins at the left and leaves the face free, also a long one', () => {
  for (const title of ['mo', 'bartholomew', 'm'.repeat(12)]) {
    const [from = 0, free = 0, tagged = 0, left = 0] = nameOn(title, seatedIn(hunting(1, 'horse'), NO_RECORDS));
    assert.ok(from >= 8 && free >= 50 && tagged >= 8 && left >= 28, `${title}: ${[from, free, tagged, left].join()}`);
  }
});
