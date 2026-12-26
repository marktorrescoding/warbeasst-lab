import assert from 'node:assert/strict';
import { RULES } from '../src/rules/balance.ts';
import { CARRIES } from '../src/rules/crossing.ts';
import { act, levelIn, newGame } from '../src/rules/game.ts';
import type { Game } from '../src/rules/game.ts';
import { born, purebred } from '../src/rules/creature.ts';
import { fighter } from '../src/rules/fight.ts';
import { stat } from '../src/rules/force.ts';
import { BASICS, CALLS, PARTS, SLOTS, TELLS } from '../src/rules/moves.ts';
import type { Move, Part } from '../src/rules/moves.ts';
import { breakable } from '../src/rules/wounds.ts';
import { secret, SECRET_IDS } from '../src/rules/secrets.ts';
import { area, AREA_IDS, species, STARTERS, STATS } from '../src/rules/species.ts';
import type { SpeciesId } from '../src/rules/species.ts';
import { DOT } from '../src/ui/dots.ts';
import { hasLetter, roleFor, wideIn } from '../src/ui/glyphs.ts';
import { callStep, sheets } from '../src/ui/howto.ts';
import type { Lesson } from '../src/ui/howto.ts';
import { lean } from '../src/ui/lean.ts';
import { UNDECIDED } from '../src/ui/page.ts';
import type { Choice } from '../src/ui/page.ts';
import { pageFor } from '../src/ui/pages.ts';
import { points } from '../src/ui/points.ts';
import { NO_RECORDS } from '../src/ui/records.ts';
import { fresh, names, seat, store, unseat } from '../src/ui/seats.ts';
import { linesFit, shapeOf, wrapped } from '../src/ui/sheet.ts';
import { remember } from '../src/ui/store.ts';
import type { Widget } from '../src/ui/widgets.ts';
import { at, check, finish, hunting, onMap, ruled } from './arena.ts';

const STILL = { tick: 0, dots: 3, calm: false, doing: null, flash: null, caption: '' };
const OPEN = { kind: 'desk', to: 'howto' } as const;
const LAB = { kind: 'desk', to: 'lab howto' } as const;
const SHUT = { kind: 'desk', to: 'shut' } as const;
const everySheet = () => [...sheets('game'), ...sheets('lab')];
const wordsOf = (lesson: Lesson): string => everySheet().flatMap(({ notes }) => notes).find((note) => note.lesson === lesson)?.words ?? '';

// Each rule set to something the game would never use, and what the sheet has to say then.
const LASTS = RULES.lastsFor;
const SAID: readonly (readonly [Lesson, object, string])[] = [
  ['charge', { full: 9 }, 'The 9 bars'], ['charge', { chargeBase: 0, chargeStep: 1, start: 4 }, '50% more damage than with 4'],
  ['guard', { counter: 7 }, 'your other moves gain 7 extra charge'], ['guard', { through: 0.71 }, 'you take 71% of the damage'],
  ['card', { fullAim: 0.71 }, 'bars adds 71% to it'], ['card', { full: 9 }, 'A full charge of 9 bars'],
  ['card', { spread: { least: 0.21, most: 0.71 } }, 'between 21% and 71%'], ['dodge', { leastHit: 0.07 }, 'never goes below 7% unless the enemy is blind'],
  ['aim', { hit: 0.3 }, 'If that is 30,'], ['aim', { aimed: 0.71 }, 'takes 14.2 health'], ['aim', { part: 3 }, "and 60% of that part's bar"],
  ['focus', { focusCharge: 7 }, 'the move you pick 7 more charge'], ['focus', { focus: 8 }, 'You get 8 focus'],
  ['focus', { chargeBase: 0, chargeStep: 1, start: 2 }, 'From 2 bars to 4 is 100% more damage'], ['focus', { full: 9 }, 'and 9 bars add'], ['focus', { fullAim: 0.71 }, 'bars add 71% to your chance to hit'],
  ['level', { kills: [2, 5, 9] }, 'needs 2 skulls to reach level 2. The next levels need 3 and 4 more'], ['level', { kills: [2, 5, 9] }, 'Level 4 is the highest'], ['level', { level: 0.71 }, 'adds 71% damage'],
  ['moves', { aim: { ...RULES.aim, bite: 0.71 } }, 'a bite hits 71% of the time'], ['moves', { aim: { ...RULES.aim, leg: 0.72 } }, 'a leg attack 72%'], ['moves', { aim: { ...RULES.aim, body: 0.73 } }, 'a body attack 73%'],
  ['moves', { shift: 7 }, 'by no more than 7 in all'], ['moves', { specialCharge: 5 }, 'needs 5 bars before you can use it'],
  ['broken', { broken: 0.23 }, 'works at 23% until you mend it'], ['broken', { broken: 0.23 }, 'does 23% of its damage too'], ['broken', { mend: { cost: 7 } }, 'mend it at home for 7 DNA'],
  ['status', { bleed: 0.07 }, 'Bleed takes 7 health'], ['status', { lastsFor: { ...LASTS, bleed: 9 } }, 'each turn, for 9 turns'], ['status', { poison: 0.025 }, 'Poison takes 2.5 health'],
  ['more', { lastsFor: { ...LASTS, blind: 7 } }, 'Blind lasts 7 turns'], ['more', { lastsFor: { ...LASTS, fear: 1 } }, 'Fear lasts 1 turn:'], ['more', { lastsFor: { ...LASTS, rage: 8 } }, 'Rage lasts 8 turns'], ['more', { rage: 1.71 }, 'attacks do 71% more damage'],
  ['stand', { rally: { cost: 17 } }, '17 DNA at home brings yours back'],
  ['health', { base: 0 }, '25% less'], ['attack', { base: 0 }, '33% more'], ['defense', { base: 0 }, '25% less'], // 3 and 4 are then all there is
  ['dodge', { aimStep: 0.17 }, '17% off'], ['senses', { aimStep: 0.17 }, 'adds 17% to your chance to hit'], ['senses', { luck: 0.07 }, 'critical hit is 7%,'], ['senses', { keen: 0.09 }, 'plus 9% for each point of senses'],
  ['senses', { luckMost: 0.71 }, 'It stops at 71%'], ['senses', { critical: 7 }, '7 times the damage'],
  ['spoils', { lick: 0.71 }, 'gives back 71% of your full health'], ['spoils', { lick: 0.71 }, 'and 71% of every hurt part'], ['spoils', { feast: 7 }, 'Feast gives 7 DNA'],
  ['spoils', { stalk: 1 }, 'with 1 more charge in the next fight'], ['charge', { start: 4, apart: 2 }, 'have 2, 4 and 6 charge, in random order. Other moves have 4'], ['watch', { start: 4, apart: 2 }, 'one of its attacks starts with 6'],
  ['dna', { heal: { cost: 7, amount: 0.71 } }, '7 DNA gives back 71% of your full health'], ['dna', { heal: { cost: 7, amount: 0.71 } }, 'and 71% of every hurt part'], ['dna', { heal: { ...RULES.heal, more: 4 } }, 'Each heal costs 4 more'],
  ['dna', { mend: { cost: 7 } }, 'Mending a broken part costs 7 DNA'], ['dna', { mutate: [71, 82, 93] }, 'costs 71 DNA, and the next ones 82 and 93'], ['dna', { bossDna: 7 }, 'Beating a boss gives 7 DNA'],
  ['death', { body: 7 }, 'to get 7 DNA'], ['limit', { cap: 23 }, 'can hold 23 points in all'],
];
check('change a rule and how to play says the new number', () => {
  for (const [lesson, changed, said] of SAID) {
    assert.ok(!wordsOf(lesson).includes(said), `${lesson} already says ${said}`);
    ruled(changed, () => { assert.ok(wordsOf(lesson).includes(said), `${said}: ${wordsOf(lesson)}`); });
  }
});
check('the two stances it describes are the ones the enemy takes', () => {
  assert.deepEqual([TELLS.bite, TELLS.guard], ['head low, jaws parted', 'leaning away']); // changed? then change the sentence under "Watch the enemy" too
});
const widthOf = (words: string): number => wideIn(roleFor(1), words) * DOT;
check('every sentence fits its row at full size, in letters the game has', () => {
  for (const { notes } of everySheet()) for (const { title, words } of notes) {
    const { room } = shapeOf(notes.length);
    const lines = wrapped(words, room, widthOf);
    assert.equal(lines.join(' '), words);
    assert.ok(lines.length <= linesFit(notes.length), `${title}: ${lines.length} lines`);
    for (const line of lines) assert.ok(widthOf(line) <= room, line);
    for (const letter of words) assert.ok(hasLetter(roleFor(1), letter), `no ${letter}`);
  }
});

const pressesIn = (widgets: readonly Widget[]): [string, unknown][] => widgets.flatMap((widget): [string, unknown][] => ('press' in widget ? [[widget.label, widget.press]] : []));
const sheetAt = (sheet: number, about: 'game' | 'lab') => pageFor(hunting(1, 'dog'), { ...UNDECIDED, desk: about === 'game' ? 'howto' : 'lab howto', sheet }, STILL);
check('each sheet is read aloud in full, a click goes on to the next, and the last one closes', () => {
  for (const about of ['game', 'lab'] as const) for (const [i, { title, notes }] of sheets(about).entries()) {
    const all = sheets(about);
    const { widgets, alt } = sheetAt(i, about);
    const last = i === all.length - 1;
    const presses = new Map(pressesIn(widgets));
    assert.ok(alt.includes(about === 'game' ? `${i + 1} of 5. ${title}` : `How to play. ${title}`));
    for (const note of notes) assert.ok(alt.includes(`${note.title}: ${note.words}`), note.title);
    const anywhere = widgets.find((widget) => widget.kind === 'spot');
    assert.deepEqual([anywhere?.box, anywhere?.press], [[0, 0, 480, 270], last ? SHUT : { kind: 'sheet', at: i + 1 }]);
    assert.deepEqual(presses.get('close'), SHUT);
    assert.deepEqual([presses.get('previous page'), presses.get('next page')], [i === 0 ? undefined : { kind: 'sheet', at: i - 1 }, last ? undefined : { kind: 'sheet', at: i + 1 }]);
  }
});
check('how to play has five pages and not a word about the lab, whose own page is behind the button in the lab', () => {
  assert.ok(sheets('game').length <= 5, 'Nick: no more than 5 pages'); // a sixth page? Then something has to go, or two pages become one
  assert.deepEqual([sheets('game').length, sheets('lab').length], [5, 1]);
  assert.ok(!/\blab\b|\bpods?\b|unholy union/i.test(JSON.stringify(sheets('game'))));
  const inLab: Choice = { ...UNDECIDED, lab: true };
  const open = { ...newGame(1), mixing: true };
  const button = (choice: Choice) => pageFor(open, choice, STILL).widgets.flatMap((widget) => ('press' in widget && widget.label === 'how to play' && widget.press?.kind === 'desk' ? [widget.press] : []));
  assert.deepEqual([button(UNDECIDED), button(inLab)], [[OPEN], [LAB]]);
  const there = lean(LAB, inLab);
  assert.match(pageFor(open, there, STILL).alt, /^How to play\. The lab and the Unholy Union\./);
  const back = lean(SHUT, there);
  assert.deepEqual([back.desk, back.lab], ['shut', true]); // closing it leaves you in the lab
});
check('how to play explains the game and names no animal', () => {
  const told = everySheet().flatMap(({ title, notes }) => [title].concat(notes.flatMap((note) => [note.title, note.words]))).join(' ');
  const animals = [...STARTERS, ...AREA_IDS.flatMap((id) => area(id).prey), ...AREA_IDS.map((id) => area(id).boss)].map((id) => species(id).name);
  assert.equal(animals.length, 48);
  for (const name of [...animals, ...SECRET_IDS.map((id) => secret(id).name)]) assert.ok(!new RegExp(`\\b${name}s?\\b`, 'i').test(told), name);
});
check('it always opens on the first sheet', () => {
  const third = lean({ kind: 'sheet', at: 2 }, lean(OPEN, UNDECIDED));
  assert.deepEqual([third.desk, third.sheet], ['howto', 2]);
  assert.equal(lean(OPEN, lean(SHUT, third)).sheet, 0);
});
check('it opens from the start screen and from the settings, also in the middle of a fight', () => {
  const start = pageFor(newGame(1), UNDECIDED, STILL).widgets;
  const settings = pageFor(hunting(1, 'dog'), { ...UNDECIDED, desk: 'open' }, STILL).widgets;
  for (const widgets of [start, settings]) {
    const [card, ...more] = widgets.filter((widget) => (widget.kind === 'card' || widget.kind === 'chip') && widget.title === 'how to play');
    assert.ok(card !== undefined && 'press' in card && more.length === 0);
    assert.deepEqual(card.press, OPEN);
    for (const widget of widgets) if (widget.kind === 'card') assert.ok(widget.box[1] + widget.box[3] <= 268, widget.title); // all of it on the screen
  }
});

// ---------- the three choices after a win ----------
type Hurt = { readonly hp: number; readonly tail?: number };
const wonBy = (id: SpeciesId, { hp, tail = 1 }: Hurt): Game => {
  const game = finish(hunting(1, id));
  const { self } = at(game, 'spoils');
  self.hp = hp;
  self.parts.tail = tail;
  return game;
};
const cardIn = (game: Game, title: string): { readonly note: string; readonly hint: string } => {
  const card = pageFor(game, UNDECIDED, STILL).widgets.find((widget) => widget.kind === 'card' && widget.title === title);
  assert.ok(card?.kind === 'card');
  return card;
};
const promised = (words: string): number => Number(/\d+/.exec(words)?.[0] ?? 0);
const lickedBy = (id: SpeciesId, hurt: Hurt): void => {
  const game = wonBy(id, hurt);
  const { note, hint } = cardIn(game, 'lick wounds');
  const { fight: { you } } = at(act(game, { do: 'lick' }), 'fight');
  assert.equal(note.includes('health') ? promised(note) : 0, points(you.hp) - points(hurt.hp), `${id} ${note}`);
  assert.ok(!note.includes('health') || hint.includes(`${points(you.hp)} of 100`), hint);
  const { tail = 1 } = hurt;
  assert.equal(/your tail heals/i.test(hint), tail > 0 && tail < 1);
  if (tail === 0) assert.equal(you.parts.tail, 0);
  else if (tail < 0.5) assert.equal(Math.round((you.parts.tail - tail) * 100), Number(/by up to (\d+)%/.exec(hint)?.[1])); // too badly hurt to heal completely
};
check('lick wounds heals exactly what its card says', () => {
  for (const id of ['dog', 'pig'] as const) for (const hp of [0.004, 0.42, 0.777, 0.9, 1]) for (const tail of [0, 0.2, 1]) lickedBy(id, { hp, tail });
  ruled({ lick: 0.11 }, () => { lickedBy('dog', { hp: 0.42, tail: 0.2 }); });
  assert.deepEqual([1, 0.2].map((tail) => cardIn(wonBy('dog', { hp: 1, tail }), 'lick wounds').note), ['nothing to heal', '+35% hurt parts']);
});
const fed = (id: SpeciesId): number => {
  const game = wonBy(id, { hp: 1 });
  at(game, 'spoils').run.dna = 5;
  const { note, hint } = cardIn(game, 'feast');
  const { run: { dna } } = at(act(game, { do: 'feast' }), 'fight');
  assert.deepEqual([promised(note), promised(hint)], [dna - 5, dna]);
  return dna - 5;
};
check('feast gives exactly the DNA its card says', () => {
  assert.equal(fed('goat'), fed('dog') + 1);
  ruled({ feast: 7 }, () => { assert.equal(fed('dog'), 7); });
});
const stalked = (): void => {
  const game = wonBy('dog', { hp: 1 });
  const { note, hint } = cardIn(game, 'stalk');
  const { fight: { you: { charge } } } = at(act(game, { do: 'stalk' }), 'fight');
  assert.deepEqual([promised(note), promised(hint)], [charge.call - RULES.start, charge.call - RULES.start]); // every fight starts with 3 on a call; the three attacks differ
};
check('stalk gives exactly the charge its card says, never past full', () => {
  stalked();
  ruled({ stalk: 1 }, stalked);
  ruled({ stalk: 9 }, stalked);
});

check('only a name that never played here is new', () => {
  for (const name of names()) unseat(name);
  assert.equal(seat('mo').isNew, true);
  store('mo', { saved: fresh(), game: newGame(3), records: NO_RECORDS, pool: [] });
  assert.deepEqual([seat('mo').isNew, seat('will').isNew], [false, true]);
  remember('dogwolfshittyboy-players', 'mo:1-1 5 0/// 0///'); // the rules changed, so the run is gone, but not the player
  assert.deepEqual([seat('mo').outdated, seat('mo').isNew], [true, false]);
  unseat('mo');
  remember('dogwolfshittyboy-game', '6 77 0 3 2'); // a game from before there were names
  assert.equal(seat('mo').isNew, false);
  remember('dogwolfshittyboy-game', '');
});
// ---------- numbers that are not in RULES ----------
const stepsOf = (call: Move): number[] => Object.values({ ...call.sap, ...call.lift }).map(Math.abs);
// The same for a number that lives in a move: changed for as long as `body` takes.
const moved = <Holder extends object>(holder: Holder, changed: Partial<Holder>, body: () => void): void => {
  const before = { ...holder };
  try {
    Object.assign(holder, changed);
    body();
  } finally { Object.assign(holder, before); }
};
check('the numbers that live outside RULES are the ones on the sheets: a body attack, a call, the places to mutate, the areas, the highest level', () => {
  assert.deepEqual([...new Set(Object.values(CALLS).flatMap(stepsOf))], [callStep()]); // two sizes of call? Then the sentence needs both
  const [drains, calls] = ["also takes 4 charge from each of the enemy's moves", 'A call does no damage: it changes a stat by 5 until the fight ends'];
  assert.ok(!wordsOf('moves').includes(drains) && !wordsOf('moves').includes(calls));
  moved(BASICS.body, { drain: 4 }, () => { assert.ok(wordsOf('moves').includes(drains), wordsOf('moves')); });
  moved(CALLS.howl.lift, { attack: 5 }, () => { assert.ok(wordsOf('moves').includes(calls), wordsOf('moves')); });
  assert.ok(wordsOf('dna').includes(`one each for your ${SLOTS.slice(0, -1).join(', ')} and ${SLOTS.at(-1)}.`));
  assert.ok(wordsOf('goal').includes(`Each of the ${AREA_IDS.length} areas`) && wordsOf('goal').includes(`beaten the other ${AREA_IDS.length - 1}.`));
  const { run } = at(onMap(), 'map');
  const levels = [0, 1, 2].map((times) => { for (const id of AREA_IDS) run.beaten[id] = times; return levelIn(run); });
  assert.deepEqual(levels.slice(1), [RULES.kills.length + 1, RULES.kills.length + 1]); // no enemy attack can be trained further than the highest level
  assert.ok(levels[0] === 1 && wordsOf('goal').includes(`raises your level by 1, up to ${levels[2]}: that is the level of each enemy's best attack`));
});
// What the rules do to an animal with this part broken, against what the sheet says of it.
const sentenceFor = (part: Part): string => wordsOf('broken').split('. ').find((each) => each.startsWith(`For the ${part}`)) ?? '';
check('broken parts names, for each part, exactly the stats and the attack that the rules weaken, and by how much', () => {
  const whole = fighter(born(purebred('dog')), 'player');
  for (const part of PARTS) {
    const hurt = structuredClone(whole);
    hurt.parts[part] = 0;
    if (!breakable(whole, part)) {
      assert.deepEqual([sentenceFor(part), wordsOf('broken').includes(`The ${part} cannot break.`)], ['', true]);
      continue;
    }
    const weaker = STATS.filter((name) => stat(hurt, name) < stat(whole, name));
    assert.deepEqual(weaker, CARRIES[part]);
    for (const name of weaker) assert.equal(stat(hurt, name), stat(whole, name) * RULES.broken, `${part} ${name}`);
    for (const name of STATS) assert.equal(sentenceFor(part).includes(name === 'attack' ? 'the attack stat' : name), weaker.includes(name), `${part} ${name}`);
    assert.equal(sentenceFor(part).includes('a bite'), BASICS.bite.part === part);
    assert.equal(sentenceFor(part).includes('a leg attack'), [BASICS.claw, BASICS.kick, BASICS.punch].every((move) => move.part === part));
  }
});
check('on a sheet of small rows every title ends before its sentences begin', () => {
  for (const { notes } of everySheet()) {
    const { from } = shapeOf(notes.length);
    if (from >= 100) continue; // a tall row has its title above the sentences
    for (const { title } of notes) assert.ok(wideIn(roleFor(1.05), title) * DOT <= from - 28 - 4, `${title} runs into its sentences`); // 28: where sheet.ts starts a title
  }
});
check('a sentence fills each line before it starts the next, and loses no word', () => {
  assert.deepEqual(wrapped('one two three four five', 13, (words) => words.length), ['one two three', 'four five']);
  assert.deepEqual(wrapped('one two', 13, (words) => words.length), ['one two']);
});
