import assert from 'node:assert/strict';
import { born, purebred } from '../src/rules/creature.ts';
import { fighter } from '../src/rules/fight.ts';
import { newGame } from '../src/rules/game.ts';
import { artOf, COVER_IDS } from '../src/ui/covers.ts';
import type { CoverId } from '../src/ui/covers.ts';
import { DOT, drawPicture, mix, sizeOf } from '../src/ui/dots.ts';
import type { PictureId } from '../src/ui/dots.ts';
import { depthAt, homeSkin } from '../src/ui/homes.ts';
import { markFor } from '../src/ui/marks.ts';
import { UNDECIDED } from '../src/ui/page.ts';
import type { Showing } from '../src/ui/page.ts';
import { pageFor } from '../src/ui/pages.ts';
import { MOVES } from '../src/ui/pill.ts';
import type { Of, Widget } from '../src/ui/widgets.ts';
import { PLACES } from '../src/ui/scenery.ts';
import { check, hunting } from './arena.ts';

// The pictures on the buttons.
const SHOWING: Showing = { tick: 0, dots: 3, doing: null, flash: null, caption: '', calm: true };
const paintedBy = (id: PictureId): string[] => {
  const [w, h] = sizeOf(id);
  const pixels = Array.from({ length: w * h }, () => '');
  drawPicture(id, (left, top, wide, colour) => {
    assert.match(colour, /^#[\da-f]{6}$/, `${id} paints with ${colour}`);
    assert.ok(left >= 0 && left + wide <= w && top < h, `${id} paints outside itself`);
    pixels.fill(colour, top * w + left, top * w + left + wide);
  });
  return pixels;
};
const lightOf = (colour: string): number => [0.3, 0.59, 0.11].reduce((sum, part, i) => sum + part * Number.parseInt(colour.slice(1 + i * 2, 3 + i * 2), 16), 0);

// A button in the list of the settings, and one on a page with few of them, in dots.
const [LIST, CARD] = [40, 78];
const LAB: ReadonlyMap<CoverId, readonly [w: number, h: number]> = new Map([['union', [216, 32]], ['begin', [216, 32]], ['brags', [124, 22]], ['record', [124, 22]], ['howto', [124, 22]]]);
const SETTINGS = ['sound', 'sound off', 'music', 'music off', 'credits', 'rename', 'delete', 'restart'] as const;
const bothOf = (id: CoverId): PictureId[] => [artOf(id, LIST), artOf(id, CARD)];
const highOf = (id: PictureId): number => {
  if (!id.startsWith('plain')) return 68;
  return id.endsWith('tall') || id === 'plain more' || id === 'plain skip' ? CARD : LIST;
};
check('every picture fills its button and shows something', () => {
  for (const id of [...COVER_IDS.flatMap(bothOf), ...PLACES]) {
    const pixels = paintedBy(id);
    assert.ok(pixels.every((colour) => colour !== ''), `${id} leaves holes`);
    assert.ok(new Set(pixels).size >= 3, `${id} is nearly empty`);
    if (id !== 'heal') assert.deepEqual(sizeOf(id), [186, highOf(id)], `${id} is another size than its button`);
  }
});
check('the five low buttons of the lab have pictures of their own, as large as the button', () => {
  for (const [id, size] of LAB) {
    const art = artOf(id, size[1]);
    assert.deepEqual([art, sizeOf(art)], [`low ${id}`, size]);
    assert.ok(new Set(paintedBy(art)).size >= 3 && !paintedBy(art).includes(''), `${art} leaves holes`);
  }
});
check('every cover has drawings of its own, and a low button never gets half of a tall one', () => {
  const all = COVER_IDS.flatMap((id) => bothOf(id).filter((art, i, both) => both.indexOf(art) === i));
  assert.equal(new Set(all).size, all.length);
  for (const id of ['howto', 'back', ...SETTINGS] as const) assert.deepEqual(sizeOf(artOf(id, LIST)), [186, LIST], `${id} is cut off in a long list`);
  for (const id of ['rename', 'delete', 'restart'] as const) assert.deepEqual(sizeOf(artOf(id, CARD)), [186, CARD], `${id} is stretched on a large button`);
});
check('every attack leaves a mark of its own at the right of its card, and none behind its name', () => {
  const marks = [...['swipe', 'buck', 'hook'].map((title) => markFor('leg', title)), ...(['bite', 'body', 'call', 'special', 'guard'] as const).map((move) => markFor(move, move))];
  assert.equal(new Set(marks).size, 8);
  for (const id of new Set(marks)) {
    const pixels = paintedBy(id);
    const [w] = sizeOf(id);
    const at = (from: number, to: number): number => pixels.filter((colour, i) => colour !== '' && i % w >= from && i % w < to).length;
    assert.deepEqual(sizeOf(id), [186, 78], `${id} would leave streaks on a tall card`);
    assert.equal(at(0, 58), 0, `${id} runs under the sign and the name`);
    assert.ok(at(118, 186) > 600, `${id} hardly shows`);
  }
  assert.deepEqual(['swipe', 'buck', 'hook'].map((title) => markFor('leg', title)), ['mark claw', 'mark kick', 'mark punch']);
});
check('the mark stays quiet enough to read white words on', () => {
  for (const { face, ledge } of Object.values(MOVES)) assert.ok(lightOf(mix(face, ledge, 0.75)) < lightOf(face), `${face} gets lighter`);
});
check('the stone goes around the edge of the button and never behind its name', () => {
  assert.ok(depthAt(0, 0, [80, 19]) < -1, 'stone outside the round corner');
  for (let x = 12; x < 68; x++) for (let y = 4; y < 15; y++) assert.ok(depthAt(x, y, [80, 19]) >= 2.7, `stone at ${x}, ${y}`);
  assert.notDeepEqual(homeSkin({ home: 'farm', extinct: false }), homeSkin({ home: 'woods', extinct: false }));
});
const flee = (id: 'cat' | 'horse'): Widget | undefined => {
  const game = hunting(1, id);
  return pageFor(game, UNDECIDED, SHOWING).widgets.find((widget) => widget.kind === 'chip' && widget.title === 'flee');
};
check('fleeing shows your own animal', () => {
  for (const id of ['cat', 'horse'] as const) {
    const widget = flee(id);
    assert.ok(widget?.kind === 'chip' && widget.cover !== null && typeof widget.cover !== 'string' && 'leaving' in widget.cover);
    assert.equal(widget.cover.leaving.creature.genome.tail, fighter(born(purebred(id)), 'player').creature.genome.tail);
  }
});
type Covered = Pick<Of<'chip'>, 'box' | 'cover'>;
// Its face is two lower than its box, and a drawing has two dots for each step.
const fits = ({ box: [, , w, h], cover }: Covered): boolean => {
  const high = (h - 2) / DOT;
  return typeof cover === 'string' && sizeOf(artOf(cover, high)).join() === [w / DOT, high].join();
};
const LOW = new Map<string, CoverId>([['begin', 'begin'], ['back', 'back'], ['brags', 'brags'], ['record', 'record'], ['how to play', 'howto'], ['Unholy Union', 'union']]);
check('a low button of the lab has its drawing only if there is one as wide and as high as the button', () => {
  const pages = ([['dog', 'dog'], ['dog', 'cat']] as const).map((parents) => pageFor({ ...newGame(1), mixing: true }, { ...UNDECIDED, lab: true, parents }, SHOWING));
  const low = pages.flatMap(({ widgets }) => widgets.filter((widget): widget is Of<'chip'> => widget.kind === 'chip'));
  assert.deepEqual([...new Set(low.map(({ title }) => title))], [...LOW.keys()]);
  for (const chip of low) {
    const own = LOW.get(chip.title) ?? null;
    assert.deepEqual(chip.cover, fits({ ...chip, cover: own }) ? own : null, chip.title);
  }
});
check('how to play has its drawing in the settings, as wide and as high as the button', () => {
  const button = pageFor(newGame(1), { ...UNDECIDED, desk: 'open' }, SHOWING).widgets.find((widget): widget is Of<'card'> => widget.kind === 'card' && widget.title === 'how to play');
  assert.ok(button !== undefined);
  assert.deepEqual([button.cover, artOf('howto', LIST), fits(button)], ['howto', 'plain howto', true]);
});
