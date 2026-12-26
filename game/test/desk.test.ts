import assert from 'node:assert/strict';
import { newGame } from '../src/rules/game.ts';
import { BESIDE } from '../src/ui/controls.ts';
import { artOf } from '../src/ui/covers.ts';
import { DOT } from '../src/ui/dots.ts';
import { roleFor, wideIn } from '../src/ui/glyphs.ts';
import { UNDECIDED } from '../src/ui/page.ts';
import type { Desk, Showing } from '../src/ui/page.ts';
import { pageFor, whoPage } from '../src/ui/pages.ts';
import { CAPTION, linesIn, spoken } from '../src/ui/pen.ts';
import { NAME_ROOM, tidy } from '../src/ui/players.ts';
import { paint } from '../src/ui/widgets.ts';
import type { Of } from '../src/ui/widgets.ts';
import { at, check, onMap } from './arena.ts';
import { recorder } from './recorder.ts';

// The buttons of the settings.
const STILL = { tick: 0, dots: 3, calm: true, doing: null, flash: null, caption: '', player: 'mo', names: ['mo', 'will'], typed: 'bill', quiet: { sound: false, music: false } } as const satisfies Showing;
const cardsOn = (desk: Desk, more: Partial<Showing> = {}): Of<'card'>[] =>
  pageFor(newGame(1), { ...UNDECIDED, desk }, { ...STILL, ...more }).widgets.flatMap((widget) => (widget.kind === 'card' ? [widget] : []));
const artOn = ({ cover, box }: Of<'card'>): string => (typeof cover === 'string' ? artOf(cover, (box[3] - 2) / DOT) : 'an animal');

check('every button of the settings has a picture of its own, made for a low button', () => {
  const list = cardsOn('open');
  assert.deepEqual(list.map(({ title }) => title), ['sound', 'music', 'mo', 'rename', 'delete', 'restart', 'how to play', 'credits', 'back']);
  assert.deepEqual(list.map(artOn), ['plain sound', 'plain music', 'an animal', ...['rename', 'delete', 'restart', 'howto', 'credits', 'back'].map((name) => `plain ${name}`)]);
});
const pictures = (sound: boolean, music: boolean): string[] => cardsOn('open', { quiet: { sound, music } }).slice(0, 2).map(artOn);
check('sound and music go dark on their own when they are off', () => {
  assert.deepEqual(pictures(true, false), ['plain sound off', 'plain music']);
  assert.deepEqual(pictures(false, true), ['plain sound', 'plain music off']);
});
const first = (desk: Desk): (string | undefined)[] => cardsOn(desk).slice(0, 1).flatMap((card) => [card.title, artOn(card), card.press?.kind]);
check('whatever asks first keeps its picture on the large button', () => {
  assert.deepEqual(first('rename'), ['rename', 'plain rename tall', 'rename']);
  assert.deepEqual(first('forget'), ['delete', 'plain delete tall', 'forget']);
  assert.deepEqual(first('sure'), ['restart', 'plain restart tall', 'restart']);
});

const widthOf = (words: string): number => wideIn(roleFor(1), words) * DOT;
check('starting over says what is lost and what is kept, in two lines that fit, and to a screen reader too', () => {
  const { alt, widgets } = pageFor(newGame(1), { ...UNDECIDED, desk: 'sure' }, STILL);
  const [words = ''] = widgets.flatMap((widget) => (widget.kind === 'words' ? [widget.words] : []));
  assert.match(words, /if you are in a life now, it ends.*latest life.*last body is gone/);
  assert.ok(alt.includes(words));
  for (const line of linesIn(spoken(words), CAPTION, widthOf)) assert.ok(widthOf(line) <= CAPTION, line);
});
const renaming = (typed: string) => cardsOn('rename', { typed }).slice(0, 1).map(({ press, hint }) => [press === null, hint]);
check('a grey button says why: no name yet, the same name, or an area that is beaten', () => {
  assert.deepEqual(['', 'mo', 'will', 'bill'].flatMap(renaming), [[true, 'type a name first'], [true, 'type a different name'], [true, 'will already plays here'], [false, '']]);
  const play = (typed: string) => whoPage({ names: [], name: null, typed }, STILL).widgets.flatMap((widget) => (widget.kind === 'card' ? [widget.hint] : []));
  assert.deepEqual([play(''), play('mo')], [['type a name first'], ['']]);
  const map = onMap();
  at(map, 'map').run.beaten.woods = 1;
  const areas = pageFor(map, UNDECIDED, STILL).widgets.flatMap((widget) => (widget.kind === 'card' ? [[widget.press === null, widget.hint]] : []));
  assert.deepEqual(areas, areas.map((_, i) => (i === 0 ? [true, "you beat this area's boss. Beat the other areas first"] : [false, ''])));
});

const [LEFT, FACE] = [9, 27]; // where the name begins, and what stays free for the face
check('a name stays on its tag, however long it is', () => {
  const wide = tidy('w'.repeat(30));
  assert.equal(wide.length, NAME_ROOM);
  for (const player of ['mo', wide, 'Bartholomew the Terrible', 'M'.repeat(40)]) {
    const tag = cardsOn('open', { player }).find(({ press }) => press?.kind === 'who');
    assert.ok(tag);
    const pen = recorder();
    paint(pen, tag);
    const [x, , w] = tag.box;
    const name = pen.laid.at(-1); // on top of the place and the face
    assert.ok(name && name.to > name.from + 4, `${player} is not there`);
    assert.ok(name.from >= x + LEFT - 1 && name.to <= x + w - FACE, `${player} runs from ${name.from - x} to ${name.to - x} on a tag of ${w}`);
  }
});
check('no name is cut that the game lets you have', () => {
  const pen = recorder();
  for (const letter of 'wm0') assert.equal(pen.short(letter.repeat(NAME_ROOM), 93 - BESIDE), letter.repeat(NAME_ROOM)); // the tag has less room than the list
  const cut = pen.short('Bartholomew the Terrible', 93 - BESIDE);
  assert.ok('Bartholomew the Terrible'.startsWith(cut) && cut.length >= NAME_ROOM, cut);
});
