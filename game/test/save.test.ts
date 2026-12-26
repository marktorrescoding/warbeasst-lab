import assert from 'node:assert/strict';
import { act, newGame, options } from '../src/rules/game.ts';
import type { Game } from '../src/rules/game.ts';
import { enter, keep, savedOf } from '../src/ui/players.ts';
import { isOutdated, load, NOTHING, placeOf, poolAfter, read, relive, restart, stampOf, write } from '../src/ui/save.ts';
import type { Saved } from '../src/ui/save.ts';
import { NO_RECORDS } from '../src/ui/records.ts';
import type { Records } from '../src/ui/records.ts';
import { purebred } from '../src/rules/creature.ts';
import { RULES } from '../src/rules/balance.ts';
import { mutation, MUTATION_IDS } from '../src/rules/moves.ts';
import { SECRET_IDS } from '../src/rules/secrets.ts';
import { STARTERS } from '../src/rules/species.ts';
import type { SpeciesId } from '../src/rules/species.ts';
import { at, check, finish, hunting } from './arena.ts';

const EARNED: Saved['before'] = { mixing: true, found: ['stink', 'chair'], grave: null, beaten: ['wolf', 'boar'], records: NO_RECORDS };
const earned: Game = { ...newGame(9), mixing: true, found: ['stink', 'chair'], scene: { at: 'lab', parents: [...STARTERS, 'wolf', 'boar'] } };
const played = (before: Saved['before'], steps: number): { readonly saved: Saved; readonly game: Game } => {
  let game: Game = before === NOTHING ? newGame(9) : { ...earned, found: [...before.found] };
  const picks: number[] = [];
  for (let i = 0; i < steps; i++) {
    const index = (i * 7) % options(game).length;
    const action = options(game)[index];
    if (action === undefined) throw new Error('nothing to do');
    picks.push(placeOf(game, action));
    game = act(game, action);
  }
  return { saved: { seed: 9, before, picks }, game };
};
const back = (text: string): Game => {
  const saved = read(text);
  if (saved === null) throw new Error('unreadable');
  return load(saved);
};
const otherRules = (text: string): string => text.replace(/^(\d+)-\d+/, '$1-12345');

check('a save brings back exactly the game that was left, whatever had been earned before it', () => {
  for (const before of [NOTHING, EARNED]) {
    const { saved, game } = played(before, 60);
    assert.deepEqual({ ...back(write(saved, game)), events: [] }, { ...game, events: [] });
  }
});
check('when the rules change the run is lost, but nothing that was earned', () => {
  const { saved } = played(NOTHING, 20);
  const text = otherRules(write(saved, earned));
  assert.ok(isOutdated(text) && !isOutdated(write(saved, earned)));
  const game = back(text);
  assert.equal(game.scene.at, 'lab');
  assert.deepEqual([game.mixing, game.found], [true, ['stink', 'chair']]);
  assert.deepEqual(at(game, 'lab').parents, [...STARTERS, 'wolf', 'boar']);
});
// A body as odd as they come: a cross with mutations, broken parts and a secret.
const BODY: NonNullable<Game['grave']> = { area: 'tundra', step: 2, killer: 'hare', genome: { ...purebred('dog'), head: 'boar', tail: 'wolf' }, secret: SECRET_IDS[1] ?? null, mutations: MUTATION_IDS.slice(0, 2), broken: ['head', 'tail'] };
check('your last body lies where it fell when the rules change, through one change after another', () => {
  for (const grave of [BODY, { ...BODY, secret: null, mutations: [], broken: [] }]) {
    const { saved } = played(NOTHING, 20);
    const once = back(otherRules(write(saved, { ...earned, grave })));
    assert.deepEqual(once.grave, grave);
    const kept = read(otherRules(write(saved, { ...earned, grave })));
    assert.ok(kept !== null);
    assert.deepEqual(back(write(kept, once)).grave, grave); // an ordinary reload after it
    assert.deepEqual(back(otherRules(write(kept, once))).grave, grave); // and the next change
    assert.deepEqual([once.mixing, once.found, at(once, 'lab').parents], [true, ['stink', 'chair'], [...STARTERS, 'wolf', 'boar']]);
  }
});
check('the records, the achievements and the body all come through a change of rules together', () => {
  const records: Records = { lives: 7, fights: 41, wins: 1, stars: [], best: { areas: 5, genome: { ...purebred('dog'), legs: 'boar' }, mutations: MUTATION_IDS.slice(2, 4) }, killers: [{ id: 'wolf', times: 3 }, { id: 'hare', times: 1 }] };
  const kept = read(otherRules(write(played(NOTHING, 20).saved, { ...earned, grave: BODY }, records)));
  assert.deepEqual(kept, { seed: 9, before: { ...EARNED, records, grave: BODY }, picks: [] });
});
check('rewording a text ends no run, but changing a number does', () => {
  const plates = mutation('plates');
  const [now, reworded, stronger] = [plates, { ...plates, text: 'like a tank' }, { ...plates, stats: { ...plates.stats, defense: 3 } }].map((each) => stampOf([RULES, [each]]));
  assert.equal(reworded, now);
  assert.notEqual(stronger, now);
  assert.notEqual(stampOf([{ ...RULES, full: RULES.full + 1 }, [plates]]), now);
});
// Is Unholy Union open for whoever once came this far: after an ordinary reload, and after a change of rules?
const withBest = (areas: number | null, mixing = false): readonly boolean[] => {
  const records: Records = { ...NO_RECORDS, lives: 1, best: areas === null ? null : { areas, genome: purebred('dog'), mutations: [] } };
  const text = write({ seed: 9, before: { ...NOTHING, mixing, records }, picks: [] }, { ...newGame(9), mixing }, records);
  return [text, otherRules(text)].map((each) => back(each).mixing);
};
check('whoever once beat six areas in one life finds Unholy Union open, whatever the key was when that was saved', () => {
  assert.deepEqual([null, 0, 5, 6, 7, 12].map((areas) => withBest(areas)), [[false, false], [false, false], [false, false], [true, true], [true, true], [true, true]]);
  assert.deepEqual(withBest(5, true), [true, true]); // what was open stays open
});
check('opening Unholy Union moves no pick of a saved run: the crosses come after all the single animals', () => {
  const lab: Game = { ...newGame(9), scene: { at: 'lab', parents: [...STARTERS, 'wolf', 'boar'] } };
  const [shut, open] = [options(lab), options({ ...lab, mixing: true })];
  assert.ok(open.length > shut.length && shut.length === STARTERS.length + 2);
  assert.deepEqual(open.slice(0, shut.length), shut);
});
check('a body that was kept is met once, and not after it was avenged', () => {
  const kept: Saved = { seed: 9, before: { ...NOTHING, grave: { ...BODY, area: 'woods', step: 0 } }, picks: [] };
  const start = load(kept);
  const born = options(start).findIndex((action) => action.do === 'born');
  const home = load({ ...kept, picks: [born] });
  const there = options(home).findIndex((action) => action.do === 'hunt' && action.area === 'woods');
  const fight = load({ ...kept, picks: [born, there] });
  assert.equal(at(fight, 'fight').hunt.foes[0]?.creature.genome.body, BODY.killer);
  assert.equal(finish(fight).grave, null);
});
check('a save from before bodies were kept is read as it always was, and a spoilt body is no body', () => {
  const text = write({ seed: 9, before: NOTHING, picks: [] }, { ...earned, grave: BODY });
  const bare = write({ seed: 9, before: NOTHING, picks: [] }, earned);
  assert.ok(text.includes('|') && !bare.includes('|'));
  assert.deepEqual({ ...back(otherRules(text)), grave: null }, back(otherRules(bare)));
  for (const [good, bad] of [['tundra', 'moon'], ['hare', 'ghost'], ['boar', 'ghost']] as const) {
    const [front = '', body = ''] = otherRules(text).split('|');
    const game = back(`${front}|${body.replace(good, bad)}`);
    assert.deepEqual([game.grave, game.found], [null, ['stink', 'chair']], bad);
  }
});
check('animals beaten in a life that a change of rules cut short can still be chosen', () => {
  const alive = finish(hunting(1, 'dog'));
  const { trophies } = at(alive, 'spoils').run;
  assert.equal(trophies.length, 1);
  assert.deepEqual(at(back(otherRules(write({ seed: 1, before: NOTHING, picks: [] }, alive))), 'lab').parents, [...STARTERS, ...trophies]);
});
check('a save from before names is still played back, and rubbish is refused', () => {
  const { saved, game } = played(NOTHING, 12);
  assert.deepEqual({ ...back(`6 9 ${saved.picks.join(' ')}`), events: [] }, { ...game, events: [] });
  for (const text of ['', 'hello', '6', '6 x', '5 9 1', `${write(saved, newGame(9))} x`]) assert.equal(read(text), null, text);
});
check('restarting ends the life but keeps what was earned and every animal beaten, through a reload', () => {
  const alive: Game = { ...finish(hunting(1, 'dog')), mixing: true, found: ['stink'], grave: BODY };
  const { trophies } = at(alive, 'spoils').run;
  const again = restart(alive, 5, NO_RECORDS);
  const game = load(again);
  assert.deepEqual([at(game, 'lab').parents, game.mixing, game.found, game.grave], [[...STARTERS, ...trophies], true, ['stink'], null]);
  assert.deepEqual(back(write(again, game, NO_RECORDS)), game);
});
check('starting over right after winning keeps every animal beaten too', () => {
  const { self } = at(finish(hunting(1, 'dog')), 'spoils');
  const won: Game = { ...newGame(1), scene: { at: 'won', self, parents: [...STARTERS, 'wolf', 'moose'], bosses: [] } };
  assert.deepEqual(at(load(restart(won, 5, NO_RECORDS)), 'lab').parents, [...STARTERS, 'wolf', 'moose']);
});
// Played pick by pick, the way the game does it, until `done` says so.
type Played = { readonly saved: Saved; readonly game: Game; readonly pool: readonly SpeciesId[] };
const live = (seed: number, before: Saved['before'], done: (game: Game, pool: readonly SpeciesId[]) => boolean): Played | null => {
  let { game, pool } = relive({ seed, before, picks: [] });
  const picks: number[] = [];
  for (let i = 0; i < 400 && !done(game, pool); i++) {
    const index = (i * 7) % options(game).length;
    const action = options(game)[index];
    if (action === undefined) return null;
    picks.push(placeOf(game, action));
    game = act(game, action);
    pool = poolAfter(pool, game);
  }
  return done(game, pool) ? { saved: { seed, before, picks }, game, pool } : null;
};
const parentsLeft = ({ saved, game, pool }: Played): readonly SpeciesId[] => {
  const kept = savedOf(keep(enter([], 'nick', ''), saved, game, NO_RECORDS, pool).map(({ name, save }) => ({ name, save: otherRules(save) })));
  assert.ok(kept !== null);
  return at(load(kept), 'lab').parents;
};
const inRun = ({ scene }: Game): boolean => scene.at !== 'lab' && scene.at !== 'won';
check('new rules in the middle of a life take none of the animals it could have started as', () => {
  const life = live(9, EARNED, inRun);
  assert.ok(life !== null);
  assert.deepEqual(parentsLeft(life), [...STARTERS, 'wolf', 'boar']);
});
check('nor any won in an earlier life of the same save, nor those of this life', () => {
  const lives = Array.from({ length: 60 }, (_, seed) => live(seed, NOTHING, (game, pool) => inRun(game) && pool.length > 0)).filter((each) => each !== null);
  assert.ok(lives.length > 0, 'nobody won an animal and died');
  for (const life of lives) {
    assert.deepEqual(parentsLeft(life), [...STARTERS, ...life.pool]);
    assert.deepEqual(relive(life.saved).pool, life.pool); // a reload in between knows them too
  }
  const alive: Game = finish(hunting(1, 'dog'));
  const { trophies } = at(alive, 'spoils').run;
  assert.deepEqual(parentsLeft({ saved: { seed: 1, before: NOTHING, picks: [] }, game: alive, pool: ['moose'] }), [...STARTERS, 'moose', ...trophies]);
});
check('a save written before this, in the middle of a life, gets back what it still tells of', () => {
  const life = live(9, EARNED, inRun);
  assert.ok(life !== null);
  const old = otherRules(write(life.saved, life.game)); // no animals of the life before are written beside the run's own
  assert.equal(old.split(' ')[3]?.split('/')[1], '');
  assert.deepEqual(at(back(old), 'lab').parents, [...STARTERS, 'wolf', 'boar']);
});
