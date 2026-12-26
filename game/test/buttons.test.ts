import assert from 'node:assert/strict';
import { newGame } from '../src/rules/game.ts';
import { area, AREA_IDS, STARTERS } from '../src/rules/species.ts';
import type { SpeciesId } from '../src/rules/species.ts';
import { Buttons } from '../src/ui/buttons.ts';
import type { Button } from '../src/ui/buttons.ts';
import { lean } from '../src/ui/lean.ts';
import { cards, UNDECIDED } from '../src/ui/page.ts';
import type { CardText, Choice } from '../src/ui/page.ts';
import { pageFor } from '../src/ui/pages.ts';
import type { Press } from '../src/ui/widgets.ts';
import { check, choose, finish, hunting } from './arena.ts';

type Pointing = { readonly pointerType: 'mouse' | 'touch' };
// Just enough of a browser to put buttons on the page and point at them.
class Element {
  static made: Element[] = [];
  static byKeyboard = true;
  readonly style = {};
  readonly says = new Map<string, string>();
  readonly hears = new Map<string, (event: Pointing) => void>();
  constructor() { Element.made.push(this); }
  addEventListener(name: string, does: (event: Pointing) => void): void { this.hears.set(name, does); }
  getAttribute(name: string): string | null { return this.says.get(name) ?? null; }
  setAttribute(name: string, value: string): void { this.says.set(name, value); }
  removeAttribute(name: string): void { this.says.delete(name); }
  focus(): void { Object.assign(document, { activeElement: this }); }
  matches(): boolean { return Element.byKeyboard; }
  append(): void { this.says.set('full', 'yes'); }
  remove(): void { Element.made = Element.made.filter((each) => each !== this); }
}
Object.assign(globalThis, { innerWidth: 960, innerHeight: 540, document: { activeElement: null, createElement: () => new Element() } });

const list = (...texts: readonly (readonly [title: string, hint: string])[]): Button[] =>
  cards(texts.map(([title, hint]): CardText => ({ icon: 'paw', title, hint, press: { kind: 'who' } }))).flatMap((widget) => ('press' in widget ? [widget] : []));
const pointing = () => {
  const said: string[] = [];
  const stirs: number[] = [];
  const stage = document.createElement('div');
  Element.made = [];
  const buttons = new Buttons(stage, { press: () => undefined, over: (button) => { said.push(button?.hint ?? ''); }, stir: () => { stirs.push(1); } });
  const hear = (i: number, name: string, pointerType: Pointing['pointerType'] = 'mouse'): void => { Element.made[i]?.hears.get(name)?.({ pointerType }); };
  const point = (i: number): void => { hear(i, 'pointermove'); };
  return { buttons, hear, point, now: () => said.at(-1), stirred: () => stirs.length };
};
check('what is said about a button goes when its page goes, though the pointer never left it', () => {
  const { buttons, point, now } = pointing();
  buttons.show(list(['bite', 'hurts'], ['guard', 'goes first']), 2);
  point(1);
  assert.equal(now(), 'goes first');
  buttons.show(list(['feast', 'more DNA']), 2);
  assert.equal(now(), '');
});
check('what is said stays after a finger lifts, until another button is touched', () => {
  const { buttons, hear, now } = pointing();
  buttons.show(list(['bite', 'hurts'], ['guard', 'goes first']), 2);
  for (const name of ['pointerdown', 'pointerup', 'pointerleave']) hear(0, name, 'touch');
  assert.equal(now(), 'hurts');
  hear(1, 'pointerdown', 'touch');
  assert.equal(now(), 'goes first');
  hear(1, 'pointerleave'); // a mouse takes it along
  assert.equal(now(), '');
});
check('it keeps up with a button that changes, and goes when another takes its place', () => {
  const { buttons, point, now } = pointing();
  buttons.show(list(['bite', '2 more kills']), 2);
  point(0);
  buttons.show(list(['bite', '1 more kill']), 2);
  assert.equal(now(), '1 more kill');
  buttons.show(list(['feast', 'more DNA']), 2);
  assert.equal(now(), '');
});
check('a button lights up under the pointer, sinks while it is pressed and rests when the pointer leaves', () => {
  const { buttons, hear, point, stirred } = pointing();
  const [bite, guard] = list(['bite', ''], ['guard', '']);
  assert.ok(bite && guard);
  buttons.show([bite, guard], 2);
  const looks = () => [buttons.touch(bite), buttons.touch(guard)];
  point(0);
  assert.deepEqual(looks(), ['over', 'none']);
  hear(0, 'pointerdown');
  point(0); // moving while pressed does not let go
  assert.deepEqual(looks(), ['down', 'none']);
  hear(0, 'pointerup');
  assert.deepEqual(looks(), ['over', 'none']);
  hear(0, 'pointerdown');
  hear(0, 'pointerleave');
  assert.deepEqual(looks(), ['none', 'none']);
  const drawn = stirred();
  point(1);
  point(1); // staying put asks for no new picture
  assert.equal(stirred(), drawn + 1);
});
const spot = (label: string, press: Press | null, on = false): Button => ({ kind: 'spot', box: [0, 0, 40, 20], label, hint: '', press, on });
check('only what stays chosen is said to be pressed or not, and no question mark is read out', () => {
  const { buttons } = pointing();
  const pressed = (...all: readonly Button[]) => { buttons.show(all, 2); return Element.made.map((each) => each.getAttribute('aria-pressed')); };
  assert.deepEqual(pressed(spot('health 3', null), spot('music', { kind: 'music' }, true), spot('go on', { kind: 'skip' })), [null, 'true', null]);
  assert.deepEqual(pressed(spot('music', { kind: 'music' }), spot('earned', null, true), spot('zebra + ???', { kind: 'skip' })), ['false', null, null]); // the same buttons, saying something else
  assert.equal(Element.made[2]?.getAttribute('aria-label'), 'zebra and an unknown animal');
  assert.deepEqual(pressed(spot('settings', { kind: 'desk', to: 'open' }), spot('settings', { kind: 'desk', to: 'shut' }, true), spot('done', { kind: 'desk', to: 'shut' })), ['false', 'true', null]); // the gear, and the last sheet of how to play
});
check('escape goes back wherever there is a way back, and does nothing elsewhere', () => {
  const { buttons } = pointing();
  const back = { kind: 'desk', to: 'shut' } as const satisfies Press;
  buttons.show(cards([{ icon: 'call', title: 'sound', press: { kind: 'sound' } }, { icon: 'back', title: 'back', press: back }]).flatMap((widget) => ('press' in widget ? [widget] : [])), 2);
  assert.deepEqual([buttons.forKey('Escape'), buttons.forKey('1'), buttons.forKey('3'), buttons.forKey('a')], [back, { kind: 'sound' }, null, null]);
  buttons.show(list(['bite', '']), 2);
  assert.equal(buttons.forKey('Escape'), null);
  buttons.show([{ kind: 'spot', box: [0, 0, 480, 270], label: 'close', hint: '', press: back, on: false }], 2);
  assert.deepEqual(buttons.forKey('Escape'), back);
});

check('after a win you can also retreat, which says what it costs, and escape does not do it by accident', () => {
  const won = finish(hunting(1, 'dog'));
  const { widgets } = pageFor(won, UNDECIDED, { tick: 0, dots: 3, calm: false, doing: null, flash: null, caption: '' });
  const found = widgets.flatMap((widget) => (widget.kind === 'card' ? [widget] : []));
  assert.deepEqual(found.map(({ title }) => title), ['lick wounds', 'feast', 'stalk', 'retreat']);
  const last = found.at(-1);
  assert.match(last?.hint ?? '', /starts over/);
  assert.deepEqual(last?.press, { kind: 'act', action: { do: 'leave' } });
  assert.equal(choose(won, ({ do: verb }) => verb === 'leave').scene.at, 'map');
  const { buttons } = pointing();
  buttons.show(found, 2);
  assert.equal(buttons.forKey('Escape'), null);
  assert.deepEqual(buttons.forKey('4'), last.press);
});

const arrowKeys = (parents: readonly SpeciesId[]) => {
  const { buttons } = pointing();
  const { widgets } = pageFor({ ...newGame(1), scene: { at: 'lab', parents } }, { ...UNDECIDED, lab: true, pod: 0, leaf: 1 }, { tick: 0, dots: 3, calm: false, doing: null, flash: null, caption: '' });
  buttons.show(widgets.flatMap((widget) => ('press' in widget ? [widget] : [])), 2);
  return [buttons.forKey('ArrowLeft'), buttons.forKey('ArrowRight')];
};
check('the arrow keys turn the page of animals, and do nothing when they all fit on one', () => {
  assert.deepEqual(arrowKeys([...STARTERS, ...AREA_IDS.flatMap((id) => area(id).prey)]), [{ kind: 'leaf', page: 0 }, { kind: 'leaf', page: 2 }]);
  assert.deepEqual(arrowKeys(STARTERS), [null, null]);
});
check('in the lab the key 1 joins two animals, and then begins', () => {
  const { buttons } = pointing();
  const keyed = (made: boolean) => {
    const { widgets } = pageFor({ ...newGame(1), mixing: true, scene: { at: 'lab', parents: STARTERS } }, { ...UNDECIDED, lab: true, parents: ['dog', 'pig'], made }, { tick: 0, dots: 3, calm: false, doing: null, flash: null, caption: '', brew: 16 });
    buttons.show(widgets.flatMap((widget) => ('press' in widget ? [widget] : [])), 2);
    return [buttons.forKey('1')?.kind, buttons.forKey('2')];
  };
  assert.deepEqual([keyed(false), keyed(true)], [['unite', null], ['act', null]]);
});
const focusAfter = (byKeyboard: boolean, first: readonly Button[], held: number, then: readonly Button[]): string | null => {
  const { buttons } = pointing();
  buttons.show(first, 2);
  Element.byKeyboard = byKeyboard;
  Element.made[held]?.focus();
  buttons.show(then, 2);
  const found = Element.made.find((each) => Object.is(each, document.activeElement))?.getAttribute('aria-label') ?? null;
  Object.assign(document, { activeElement: null });
  return found;
};
check('whoever plays by keyboard keeps the place on a new page, but never lands on what deletes', () => {
  const settings = list(['sound', ''], ['delete', 'delete this player'], ['back', '']);
  const sure = list(['delete', 'this cannot be undone'], ['back', 'keep playing']);
  assert.equal(focusAfter(true, settings, 1, sure), 'back, keep playing');
  const fight = list(['bite', '50% to hit'], ['guard', 'goes first'], ['flee', '']);
  assert.equal(focusAfter(true, fight, 1, list(['bite', '60% to hit'], ['guard', 'goes first, 2 turns'])), 'guard, goes first, 2 turns');
  assert.equal(focusAfter(true, fight, 2, list(['bite', ''], ['guard', ''])), null);
  assert.equal(focusAfter(false, settings, 1, sure), null);
});
const openLab = (choice: Choice) => pageFor({ ...newGame(1), mixing: true, scene: { at: 'lab', parents: STARTERS } }, choice, { tick: 0, dots: 3, calm: false, doing: null, flash: null, caption: '' }).widgets.flatMap((widget) => ('press' in widget ? [widget] : []));
check('an animal picked by keyboard leaves the focus on the pod it went into', () => {
  const open: Choice = { ...UNDECIDED, lab: true, pod: 1 };
  const pig = openLab(open).findIndex((each) => 'title' in each && each.title === 'pig' && each.kind === 'chip');
  assert.equal(focusAfter(true, openLab(open), pig, openLab(lean({ kind: 'parent', id: 'pig' }, open))), 'pig, choose another animal');
});
check('over your last body, where there are no cards, the numbers pick a mutation', () => {
  const game = hunting(1, 'dog');
  assert.ok(game.scene.at === 'fight');
  const { run, hunt, fight: { you } } = game.scene;
  const { widgets } = pageFor({ ...game, scene: { at: 'spoils', run, hunt, self: you, gifts: ['shock', 'saw'], tricked: false } }, UNDECIDED, { tick: 0, dots: 3, doing: null, flash: null, caption: '', calm: true });
  const { buttons } = pointing();
  buttons.show(widgets.flatMap((widget) => ('press' in widget ? [widget] : [])), 2);
  assert.deepEqual(['1', '2', '3'].map((key) => { const press = buttons.forKey(key); return press?.kind === 'act' && press.action.do === 'inherit' ? press.action.id : null; }), ['shock', 'saw', null]);
});
