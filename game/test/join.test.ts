import assert from 'node:assert/strict';
import { act, options } from '../src/rules/game.ts';
import type { Game } from '../src/rules/game.ts';
import { join } from '../src/ui/join.ts';
import { NO_RECORDS, tally } from '../src/ui/records.ts';
import type { Earned, Saved } from '../src/ui/save.ts';
import { earnedOf, NOTHING, onward, placeOf, poolAfter, read, relive, restart, LONG, savedAfter, write } from '../src/ui/save.ts';
import { check } from './arena.ts';

type Played = { readonly saved: Saved; readonly text: string; readonly game: Game };
const put = (saved: Saved): Played => { const { game, records, pool } = relive(saved); return { saved, game, text: write(saved, game, records, pool) }; };
// Plays on from here, some way or other: `way` makes it a different game each time.
const on = ({ saved, game: from }: Played, steps: number, way = 7): Played => {
  let game = from;
  const picks = [...saved.picks];
  for (let i = 0; i < steps; i++) {
    const open = options(game);
    const action = open[(picks.length * way + i) % open.length];
    assert.ok(action !== undefined);
    picks.push(placeOf(game, action));
    game = act(game, action);
  }
  return put({ ...saved, picks });
};
const anew = (seed: number, before = NOTHING): Played => put({ seed, before, picks: [] });
// Somebody who has done a few things before.
const RICH: Earned = { ...NOTHING, mixing: true, found: ['stink', 'chair'], beaten: ['wolf', 'boar'], records: { ...NO_RECORDS, lives: 3, fights: 20, wins: 1, killers: [{ id: 'boar', times: 2 }] } };
const again = (text: string): Played => { const saved = read(text); assert.ok(saved !== null); return put(saved); };
const isGoing = ({ game }: Played): boolean => game.scene.at !== 'lab' && game.scene.at !== 'won';
const WAYS = Array.from({ length: 12 }, (_, i) => i);

check('the side that has moved on since both agreed is taken as it is', () => {
  const base = on(anew(4), 30);
  const later = on(base, 25);
  for (const known of [base.text, null]) {
    assert.deepEqual(join(base.text, later.text, known), { save: later.text, ended: false });
    assert.deepEqual(join(later.text, base.text, known), { save: later.text, ended: false });
  }
  assert.deepEqual(join('', later.text, null), { save: later.text, ended: false });
  assert.deepEqual(join(later.text, '', null), { save: later.text, ended: false });
  // A new life from the settings is no later moment of the old one, but it is what this computer did last.
  const fresh = put(restart(later.game, 99, relive(later.saved).records));
  assert.equal(join(fresh.text, later.text, later.text).save, fresh.text);
});
const nothingLost = (each: Earned, both: Earned): void => {
  assert.deepEqual([each.beaten.filter((id) => !both.beaten.includes(id)), each.found.filter((id) => !both.found.includes(id))], [[], []]);
  assert.ok(both.mixing || !each.mixing);
  assert.ok((both.records.best?.areas ?? 0) >= (each.records.best?.areas ?? 0));
};
const killedTimes = ({ records }: Earned): number => records.killers.reduce((sum, { times }) => sum + times, 0);
const three = (a: string, b: string, c: string): readonly [Earned, Earned, Earned] => [earnedOf(a), earnedOf(b), earnedOf(c)];
check('two different games: everything earned for good is in the one that is left, whichever computer joins them', () => {
  let apart = 0;
  for (const way of WAYS) {
    const [a, b] = [on(anew(way + 1), 90 + way * 9, 7), on(anew(way + 500, way % 2 === 0 ? RICH : NOTHING), 420 - way * 9, 11)];
    const { save, ended } = join(a.text, b.text, null);
    const [mine, theirs, both] = three(a.text, b.text, save);
    nothingLost(mine, both);
    nothingLost(theirs, both);
    for (const what of ['lives', 'fights', 'wins'] as const) assert.equal(both.records[what], mine.records[what] + theirs.records[what], what);
    assert.equal(killedTimes(both), killedTimes(mine) + killedTimes(theirs));
    assert.equal(ended, isGoing(a) && isGoing(b));
    assert.equal(join(b.text, a.text, null).save.split(' ')[1], save.split(' ')[1]); // both computers keep the same life
    apart += Number(ended);
  }
  assert.ok(apart > 5, String(apart));
});
check('the run that goes on is the same to the last bone, and plays on the same', () => {
  let went = 0;
  for (const way of WAYS) {
    const [a, b] = [on(anew(way + 1), 60 + way * 7), on(anew(way + 900), 300, 5)];
    const { game } = again(join(a.text, b.text, null).save);
    if (game.scene.at === 'lab') continue;
    const kept = [a, b].find((each) => JSON.stringify(each.game.scene) === JSON.stringify(game.scene) && each.game.seed === game.seed);
    assert.ok(kept !== undefined, `${way}`);
    went += 1;
  }
  assert.ok(went > 6, String(went));
});
check('what both already had is not counted twice, and joining again changes nothing', () => {
  const base = on(anew(4), 300);
  const [a, b] = [on(base, 160, 3), on(base, 170, 5)];
  const one = join(a.text, b.text, base.text).save;
  const [was, mine, theirs, both] = [base.text, a.text, b.text, one].map((text) => earnedOf(text).records);
  assert.ok(was !== undefined && mine !== undefined && theirs !== undefined && both !== undefined && was.fights > 0 && mine.fights > was.fights && theirs.fights > was.fights);
  assert.equal(both.fights, mine.fights + theirs.fights - was.fights);
  assert.equal(both.lives, mine.lives + theirs.lives - was.lives);
  // The other computer has b and last agreed on b; this one has the joined save.
  assert.equal(join(b.text, one, b.text).save, one);
  assert.equal(join(one, one, null).save, one);
});
check('animals from the life that ended wait for the next one, which may start as them, and only that one', () => {
  let seen = 0;
  for (const way of WAYS) {
    const going = on(anew(way + 1), 1 + way * 4);
    if (!isGoing(going)) continue;
    const { save } = join(going.text, anew(way + 40, RICH).text, null);
    let { saved, game } = again(save);
    assert.deepEqual(saved.gift, ['wolf', 'boar']);
    assert.ok(earnedOf(save).beaten.includes('boar')); // new rules would not take them either
    // Played one press at a time, as the page does it.
    let { records, pool } = relive(saved);
    for (const lab of [true, false]) {
      let steps = 0;
      do {
        const action = options(game)[(steps * 7 + way) % options(game).length];
        assert.ok(action !== undefined);
        const [before, place] = [game, placeOf(game, action)];
        game = onward(before, action, saved.gift);
        records = tally(records, before, game);
        pool = poolAfter(pool, game);
        saved = savedAfter(saved, place, game, records);
        steps += 1;
      } while (game.scene.at !== 'lab' && steps < 3000);
      assert.ok(game.scene.at === 'lab');
      assert.equal(game.scene.parents.includes('boar') || !lab, true);
      if (lab) assert.equal(saved.gift, undefined);
      assert.deepEqual(put(saved).game.scene, game.scene);
      assert.deepEqual(again(write(saved, game, records, pool)).game.scene, game.scene);
    }
    seen += 1;
  }
  assert.ok(seen > 5);
});
check('a save that has grown long starts again when a life does, and nothing changes but its length', () => {
  let tried = 0;
  for (const way of WAYS.slice(0, 8)) {
    const whole = on(anew(way + 1, RICH), 250, way * 2 + 3);
    let [moves, last] = [0, 0]; // up to the last time a life was over
    relive(whole.saved, (_, now) => { moves += 1; if (now.game.scene.at === 'lab') last = moves; });
    if (last === 0) continue;
    const { saved, game } = put({ ...whole.saved, picks: whole.saved.picks.slice(0, last) });
    tried += 1;
    const { records } = relive(saved);
    assert.equal(savedAfter(saved, 0, game, records).picks.length, saved.picks.length + 1);
    const short = savedAfter({ ...saved, picks: [...saved.picks, ...Array.from({ length: LONG }, () => 0)] }, 0, game, records);
    assert.equal(short.picks.length, 0);
    const back = relive(short);
    assert.deepEqual([back.game.seed, back.records, options(back.game)], [game.seed, records, options(game)]);
  }
  assert.ok(tried > 3, String(tried));
});
