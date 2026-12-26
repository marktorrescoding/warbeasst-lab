import assert from 'node:assert/strict';
import { act, newGame, options } from '../src/rules/game.ts';
import type { Game } from '../src/rules/game.ts';
import { AREA_IDS } from '../src/rules/species.ts';
import type { SpeciesId } from '../src/rules/species.ts';
import { recordPage } from '../src/ui/record.ts';
import { cutShort, givenUp, NO_RECORDS, nemesisOf, tally } from '../src/ui/records.ts';
import type { Records } from '../src/ui/records.ts';
import { isOutdated, NOTHING, placeOf, read, relive, restart, write } from '../src/ui/save.ts';
import type { Saved } from '../src/ui/save.ts';
import { at, check, choose, finish, hunting } from './arena.ts';

// Plays whatever comes first until so many lives are over, counting on the way as the game does.
const livesOf = (lives: number, before: Saved['before'] = NOTHING): { readonly saved: Saved; readonly game: Game; readonly records: Records; readonly fights: number } => {
  let [game, records, fights, over]: [Game, Records, number, number] = [newGame(3), before.records, 0, 0];
  const picks: number[] = [];
  while (over < lives) {
    const index = (picks.length * 7) % options(game).length;
    const action = options(game)[index];
    if (action === undefined) throw new Error('nothing to do');
    const next = act(game, action);
    records = tally(records, game, next);
    over += Number(game.scene.at === 'fight' && next.scene.at === 'lab');
    fights += Number(game.scene.at === 'fight' && next.scene.at === 'spoils');
    picks.push(placeOf(game, action));
    game = next;
  }
  return { saved: { seed: 3, before, picks }, game, records, fights };
};
const back = (text: string): { readonly game: Game; readonly records: Records } => {
  const saved = read(text);
  if (saved === null) throw new Error('unreadable');
  return relive(saved);
};
const newRules = (text: string): string => text.replace(/^(\d+)-\d+/, '$1-12345');
const RICH: Records = {
  lives: 9, fights: 40, wins: 1, stars: [{ id: 'pig', star: 'gold' }, { id: 'wolf', star: 'mutated' }, { id: 'pig', star: 'mutated' }], killers: [{ id: 'wolf', times: 3 }, { id: 'boar', times: 5 }],
  best: { areas: 12, genome: { head: 'wolf', body: 'pig', legs: 'pig', tail: 'wolf', senses: 'pig', special: 'wolf' }, mutations: ['venom', 'club'] },
};

// A life that is over, with so many areas beaten and this killer.
const dead = (records: Records, animal: SpeciesId, areas: number, killer: SpeciesId): Records => {
  const was = hunting(1, animal);
  const { run, fight } = at(was, 'fight');
  AREA_IDS.forEach((id, i) => { run.beaten[id] = Number(i < areas) + Number(i + 6 < areas); });
  const foe = at(hunting(1), 'fight').fight.foe;
  const scene = { ...at(was, 'fight'), fight: { ...fight, foe: { ...foe, creature: { ...foe.creature, genome: { ...foe.creature.genome, body: killer } } } } };
  return tally(records, { scene }, { scene: { at: 'lab', parents: [] } });
};

check('lives and fights are counted once, however often the save is loaded', () => {
  const { saved, game, records, fights } = livesOf(3);
  assert.ok(records.lives === 3 && records.fights === fights && fights > 0);
  let text = write(saved, game, records);
  for (let i = 0; i < 3; i++) {
    const again = back(text);
    assert.deepEqual(again.records, records);
    text = write(saved, again.game, again.records);
  }
});
check('records from before are added to, not lost and not counted again', () => {
  const { saved, game, records } = livesOf(2, { ...NOTHING, records: RICH });
  assert.equal(records.lives, RICH.lives + 2);
  assert.deepEqual(records.best, RICH.best);
  assert.deepEqual(back(write(saved, game, records)).records, records);
});
check('new rules drop the run but not the records', () => {
  const text = newRules(write({ seed: 3, before: NOTHING, picks: [0] }, newGame(3), RICH));
  assert.ok(isOutdated(text));
  assert.deepEqual(back(text).records, RICH);
});
check('a run cut short by new rules is no life, but how far it came is kept', () => {
  const alive = hunting(1, 'pig');
  assert.deepEqual(cutShort(NO_RECORDS, alive.scene), NO_RECORDS);
  at(alive, 'fight').run.beaten.woods = 2;
  const { lives, best } = back(newRules(write({ seed: 1, before: NOTHING, picks: [] }, alive, NO_RECORDS))).records;
  assert.deepEqual([lives, best?.areas, best?.genome.head], [0, 2, 'pig']);
});
check('a save from before there were records still brings its run back', () => {
  const { saved, game, records } = livesOf(1);
  const old = write(saved, game, records).split(' ').map((part, i) => (i === 2 || i === 3 ? part.split('/').slice(0, 2).join('/') : part)).join(' ');
  assert.ok(!old.includes('/0,0,0'));
  assert.deepEqual(back(old), { game: { ...game }, records, pool: relive(saved).pool });
});
check('damaged records are empty ones, and the run is still there', () => {
  const { saved, game } = livesOf(1);
  const text = write(saved, game).split(' ').map((part, i) => (i === 2 ? '0//x,-4,1e9/dragon.3,wolf/7/wolf,pig' : part)).join(' ');
  const { game: again, records } = back(text);
  assert.deepEqual(again, game);
  assert.ok(records.lives === 1 && records.best !== null && Number.isInteger(records.fights));
});
check('the best run is the one that came furthest, and the older of two that came as far', () => {
  const first = dead(NO_RECORDS, 'dog', 3, 'wolf');
  assert.deepEqual([first.best?.areas, first.best?.genome.head], [3, 'dog']);
  assert.equal(dead(first, 'pig', 3, 'wolf').best?.genome.head, 'dog');
  assert.equal(dead(first, 'pig', 2, 'wolf').best?.genome.head, 'dog');
  assert.equal(dead(first, 'pig', 4, 'wolf').best?.genome.head, 'pig');
});
const killed = (...killers: readonly SpeciesId[]) => nemesisOf(killers.reduce((records, killer) => dead(records, 'dog', 0, killer), NO_RECORDS));
check('the nemesis is whoever killed you most, and the latest of two that did as often', () => {
  assert.equal(nemesisOf(NO_RECORDS), null);
  assert.deepEqual(killed('wolf', 'boar'), { id: 'boar', times: 1 });
  assert.deepEqual(killed('wolf', 'boar', 'wolf', 'boar', 'skunk'), { id: 'boar', times: 2 });
  assert.deepEqual(killed('boar', 'wolf', 'boar'), { id: 'boar', times: 2 });
});
check('beating the game is a fight, a life and a win, with all twelve areas', () => {
  const ready = hunting(1, 'pig');
  const scene = at(ready, 'fight');
  for (const id of AREA_IDS) scene.run.beaten[id] = id === scene.hunt.area ? 1 : 2;
  scene.hunt.step = 3;
  const won = finish(ready);
  assert.equal(won.scene.at, 'won');
  const records = tally(NO_RECORDS, ready, won);
  assert.deepEqual([records.lives, records.fights, records.wins, records.best?.areas, records.killers], [1, 1, 1, 12, []]);
  assert.deepEqual(tally(records, won, choose(won, () => true)), records);
});
check('giving up a life counts it, without a killer, and giving up in the lab counts nothing', () => {
  const alive = finish(hunting(1, 'pig'));
  const { records } = relive(restart(alive, 5, { ...RICH, best: null }));
  assert.deepEqual([records.lives, records.fights, records.best?.genome.head, records.killers], [RICH.lives + 1, RICH.fights, 'pig', RICH.killers]);
  assert.deepEqual(givenUp(RICH, newGame(1).scene), RICH);
});
check('fleeing, and a friend that leaves, are not fights won', () => {
  const game = hunting(1, 'pig');
  assert.deepEqual(tally(NO_RECORDS, game, { scene: { ...at(game, 'fight'), at: 'map', self: at(game, 'fight').fight.you } }), NO_RECORDS);
  assert.deepEqual(tally(NO_RECORDS, game, game), NO_RECORDS);
});

const SHOWING = { tick: 0, dots: 3, calm: false, doing: null, flash: null, caption: '' };
const words = (records: Records): string => recordPage(records, SHOWING).widgets.map((widget) => ('note' in widget ? `${widget.title} ${widget.note}` : '')).join('|');
check('the den says what the records say, and always lets you go back', () => {
  assert.match(words(RICH), /best run, 12 of 12 areas.*nemesis, killed you 5 times.*lives 9.*fights won 40.*times won 1/);
  for (const records of [NO_RECORDS, { ...RICH, killers: [] }, RICH, dead(NO_RECORDS, 'dog', 0, 'mammoth')]) {
    const { beasts, widgets } = recordPage(records, SHOWING);
    assert.equal(beasts.length, Number(records.best !== null) + Number(records.killers.length > 0));
    assert.ok(widgets.some((widget) => 'press' in widget && widget.press?.kind === 'desk'));
  }
});
