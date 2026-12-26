import assert from 'node:assert/strict';
import { purebred } from '../src/rules/creature.ts';
import { UNDECIDED } from '../src/ui/page.ts';
import type { Page, Showing } from '../src/ui/page.ts';
import { pageFor } from '../src/ui/pages.ts';
import type { Link } from '../src/ui/link.ts';
import { battlePage, callingPage } from '../src/online/battle.ts';
import { gameOf, lying, resultPage, versusOf } from '../src/online/bout.ts';
import { Door } from '../src/online/door.ts';
import { creatureOf } from '../src/versus/champion.ts';
import type { Champion } from '../src/versus/champion.ts';
import { startDuel } from '../src/versus/duel.ts';
import type { Match, Rival, Said } from '../src/versus/wire.ts';
import { check } from './arena.ts';

const STILL: Showing = { tick: 0, dots: 1, doing: null, flash: null, caption: '', calm: false };
const animal = (key: string, name = ''): Champion => ({ key, name, level: 6, genome: purebred('wolf'), mutations: ['club'], xp: { bite: 5, leg: 0, body: 0, call: 0, special: 0, guard: 0 }, meals: 0 });
const matchOf = (more: Partial<Match> = {}): Match => ({
  id: 1, round: 0, place: { area: 'woods', mutated: true }, fight: startDuel({ seed: 3 }, creatureOf(animal('1')), creatureOf(animal('2'))), events: [], chosen: { you: false, foe: false }, left: 60, winner: null,
  sides: { you: { player: 'mark', animal: 'bruno', level: 6, computer: false }, foe: { player: 'kim', animal: '', level: 6, computer: false } }, ...more,
});
const fightOf = (match: Match, left = 60): Page => pageFor(gameOf(match), UNDECIDED, { ...STILL, versus: versusOf(match, left) });
const wordsOn = ({ widgets }: Page): string[] => widgets.flatMap((widget) => (widget.kind === 'words' ? [widget.words] : []));
const cardsOn = ({ widgets }: Page): string[] => widgets.flatMap((widget) => (widget.kind === 'card' ? [`${widget.title}${widget.press === null ? ' (grey)' : ''}`] : []));
const does = ({ widgets }: Page): string[] => widgets.flatMap((widget) => ('press' in widget && widget.press?.kind === 'online' ? [widget.press.what.do] : []));

check('a fight against a player is the fight everybody knows, and gives nothing of the other one away', () => {
  const page = fightOf(matchOf());
  assert.deepEqual([page.place, page.step, page.scene], ['mark against kim', 0, 'mutated woods']);
  assert.deepEqual(page.widgets.flatMap((widget) => (widget.kind === 'plate' ? [[widget.name, widget.level]] : [])), [['bruno', 6], ['wolf', 6]]);
  assert.deepEqual([page.beasts.find(({ flip }) => !flip)?.mark, page.beasts.find(({ flip }) => flip)?.glint], [null, false]); // no mark where it aims, no glint of a feint
  assert.deepEqual(page.widgets.flatMap((widget) => (widget.kind === 'card' && Math.max(...widget.kills.map(Number)) > 0 ? [widget.title] : [])), []); // nobody learns anything here
  assert.ok(does(page).includes('leave') && !JSON.stringify(page.widgets).includes('"flee"'));
  assert.ok(cardsOn(page).some((title) => !title.endsWith('(grey)')));
});
check('once you have chosen, every move is grey until the round is played', () => {
  const page = fightOf(matchOf({ chosen: { you: true, foe: false } }));
  assert.ok(cardsOn(page).length >= 5 && cardsOn(page).every((title) => title.endsWith('(grey)')));
  assert.ok(does(page).includes('leave'));
  assert.ok(wordsOn(page).includes('waiting for kim'));
});
check('the words under a fight say what is going on', () => {
  const { sides } = matchOf();
  const cases: readonly [Partial<Match>, number, string][] = [
    [{}, 60, 'kim is here. Choose your move'], [{ round: 3 }, 60, ''], [{ round: 3, chosen: { you: false, foe: true } }, 60, 'kim has chosen'],
    [{ sides: { ...sides, foe: { ...sides.foe, computer: true } } }, 60, 'the computer plays for kim'], [{ round: 3 }, 12, '12 seconds left. Then the computer chooses for you'],
  ];
  for (const [more, left, words] of cases) assert.equal(versusOf(matchOf(more), left).words, words);
});
check('at the end there is only the way back, and it says who won', () => {
  for (const [winner, words] of [['you', 'you win. bruno beat wolf'], ['foe', 'you lose. wolf beat bruno']] as const) {
    const match = matchOf({ winner });
    const page = resultPage(pageFor(gameOf(match), UNDECIDED, { ...STILL, versus: versusOf(match, 0), doing: lying(match) }), match);
    assert.deepEqual([wordsOn(page), cardsOn(page), does(page)], [[words], ['back'], ['leave']]);
    assert.deepEqual(page.beasts.filter(({ down }) => down).map(({ flip }) => flip), [winner === 'you']);
  }
});
check('the battle page: who can be asked, and what can be answered', () => {
  const rival = (name: string, here: Rival['here']): Rival => ({ name, here, animal: animal('9', 'rex') });
  const stable = { mine: [animal('1', 'bruno'), animal('2')], rivals: [rival('kim', 'here'), rival('zed', 'away')] };
  const page = (more: Partial<Parameters<typeof battlePage>[0]> = {}) => battlePage({ stable, mine: stable.mine[0] ?? null, live: { asked: null, asking: null }, leaf: { mine: 0, rivals: 0 }, ...more }, STILL);
  assert.deepEqual(does(page()), ['shut', 'call', 'mine', 'mine', 'rival', 'rival']);
  assert.deepEqual(does(page({ live: { asked: { from: 'kim' }, asking: null } })), ['accept', 'refuse', 'shut', 'mine', 'mine']);
  for (const said of ['waiting', 'no', 'silent', 'gone'] as const satisfies readonly Said[]) {
    const asking = page({ live: { asked: null, asking: { to: 'kim', said } } });
    assert.deepEqual(does(asking), ['computer', 'drop', 'mine', 'mine']);
    assert.ok(wordsOn(asking).some((words) => words.includes('kim') && !words.includes('*')), said);
  }
  assert.deepEqual(does(page({ stable: { mine: [], rivals: stable.rivals }, mine: null })), ['shut']); // nothing to fight with yet
  const crowd = Array.from({ length: 30 }, (_, i) => rival(`p${i}`, 'away'));
  const shown = [0, 1, 2].flatMap((rivals) => page({ stable: { mine: stable.mine, rivals: crowd }, leaf: { mine: 0, rivals } }).widgets.flatMap((widget) => ('press' in widget && widget.press?.kind === 'online' && widget.press.what.do === 'rival' ? [widget.press.what.name] : [])));
  assert.deepEqual(shown, crowd.map(({ name }) => name));
});
check('an animal can only get a name that is typed', () => {
  assert.deepEqual([does(callingPage(animal('1'), STILL)), does(callingPage(animal('1'), { ...STILL, typed: 'rex' }))], [['cancel'], ['submit', 'cancel']]);
});

// ---------- the password ----------
const doorWith = (answers: readonly (readonly [status: number, body?: object] | null)[]) => {
  const [left, sent, entered]: [typeof answers[number][], string[], string[]] = [[...answers], [], []];
  const link: Link = async (path, name, { body } = {}) => {
    sent.push(`${path} ${name} ${JSON.stringify(body ?? null)}`);
    const [status, said = {}] = left.shift() ?? [0];
    if (status === 0) throw new Error('no answer');
    return Promise.resolve({ status, body: said });
  };
  return { sent, entered, door: new Door(link, (name, isNew) => { entered.push(`${name} ${isNew ? 'new' : 'known'}`); }) };
};
const settle = (): Promise<void> => new Promise((resolve) => { setImmediate(resolve); });
check('the password goes to the server and nowhere else: not on the page, nor in what is read aloud', async () => {
  const { door, sent, entered } = doorWith([[200, { known: true }], [401], [200]]);
  door.open('mark');
  await settle();
  const page = door.page({ ...STILL, typed: 'hunter22' });
  assert.ok(!JSON.stringify(page).includes('hunter22') && JSON.stringify(page).includes('********'));
  await door.submit('wrong one');
  assert.deepEqual([wordsOn(door.page(STILL))[0], door.isOpen, entered], ['wrong password', true, []]);
  await door.submit('hunter22');
  assert.deepEqual([door.isOpen, entered, sent.at(-1)], [false, ['mark known'], 'enter mark {"name":"mark","password":"hunter22","isNew":false}']);
});
check('a new player chooses one, and a short one is not even sent', async () => {
  const { door, sent, entered } = doorWith([[200, { known: false }], [200]]);
  door.open('kim');
  await settle();
  assert.match(wordsOn(door.page(STILL))[0] ?? '', /kim is a new player.*at least 4/);
  await door.submit('abc');
  assert.deepEqual([sent.length, does(door.page({ ...STILL, typed: 'abc' })), does(door.page({ ...STILL, typed: 'abcd' }))], [1, ['cancel'], ['submit', 'cancel']]);
  await door.submit('abcd');
  assert.deepEqual(entered, ['kim new']);
});
check('a server that does not answer is asked again, and says so meanwhile', async () => {
  const { door, sent } = doorWith([null, [200, { known: true }]]);
  door.open('mark');
  await settle();
  assert.match(wordsOn(door.page(STILL))[0] ?? '', /does not answer/);
  await door.submit('hunter22'); // nobody knows yet whether that is a new name
  assert.equal(sent.length, 1);
  for (let i = 0; i < 60; i++) door.tick();
  await settle();
  assert.deepEqual([sent.length, wordsOn(door.page(STILL))[0]], [2, 'mark, type your password']);
});
