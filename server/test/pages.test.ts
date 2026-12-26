/* eslint-disable no-await-in-loop -- time goes by here one step after another */
import assert from 'node:assert/strict';
import { purebred } from '../../game/src/rules/creature.ts';
import { options } from '../../game/src/rules/game.ts';
import type { Game } from '../../game/src/rules/game.ts';
import type { Stage } from '../../game/src/ui/borrow.ts';
import type { Link } from '../../game/src/ui/link.ts';
import { tally } from '../../game/src/ui/records.ts';
import type { Records } from '../../game/src/ui/records.ts';
import { starsFor } from '../../game/src/ui/stars.ts';
import { NOTHING, onward, placeOf, relive, savedAfter } from '../../game/src/ui/save.ts';
import type { Saved } from '../../game/src/ui/save.ts';
import { Arena } from '../../game/src/online/arena.ts';
import { Winners } from '../../game/src/online/winners.ts';
import { championFrom } from '../../game/src/versus/champion.ts';
import type { Champion } from '../../game/src/versus/champion.ts';
import { check, start } from './hall.ts';
import { asIron, choose } from './lives.ts';

// The page's own code for all this, without a page around it, talking to the real server.
Object.assign(globalThis, { document: { hidden: false } });
type Hall = Awaited<ReturnType<typeof start>>;
const linked = ({ browser }: Hall, name: string) => {
  const mine = browser(name);
  const line = { isCut: false };
  const link: Link = async (path, player, { body } = {}) => { if (line.isCut) throw new Error('no answer'); return mine.ask(path, { player, ...(body === undefined ? {} : { body }) }); };
  return { mine, link, line };
};
const until = async (what: () => boolean, tick: () => void): Promise<void> => {
  for (let i = 0; i < 400 && !what(); i++) {
    tick();
    await new Promise((resolve) => { setTimeout(resolve, 5); });
  }
  assert.ok(what());
};
const animal = (key: string, id: 'wolf' | 'bison'): Champion => ({ key, name: id, level: 6, genome: purebred(id), mutations: [], xp: { bite: 0, leg: 0, body: 0, call: 0, special: 0, guard: 0 }, meals: 0 });

const seated = async (hall: Hall, name: string, champion: Champion) => {
  const { mine, link, line } = linked(hall, name);
  await mine.enter(name, 'secret', true);
  await hall.store.keep(name, champion);
  const seen: string[] = [];
  let isPlaying = false;
  const stage: Stage = {
    say: (words) => { if (words !== '') seen.push(words); }, isPlaying: () => isPlaying,
    enter: () => { seen.push('enter'); }, rest: () => { seen.push('rest'); }, play: (playback) => { isPlaying = playback !== null; seen.push('round'); },
  };
  const arena = new Arena(link, stage);
  arena.follow(name);
  return { arena, seen, line, name, watch: () => { isPlaying = false; } };
};
check('two pages ask, accept and fight to the end, and each sees its own side', async () => {
  const hall = await start();
  const [mark, kim] = [await seated(hall, 'mark', animal('1', 'wolf')), await seated(hall, 'kim', animal('2', 'bison'))];
  const both = (): void => { for (const { arena } of [mark, kim]) arena.tick(); };
  await until(() => hall.ring.isHere('kim') && hall.ring.isHere('mark'), both);
  mark.arena.press({ do: 'battle' });
  kim.arena.press({ do: 'battle' });
  await until(() => mark.arena.mine !== null && kim.arena.mine !== null, both);
  mark.arena.press({ do: 'rival', name: 'kim' });
  await until(() => JSON.stringify(kim.arena.page({ tick: 0, dots: 1, doing: null, flash: null, caption: '', calm: true })).includes('mark wants to fight you'), both);
  kim.arena.press({ do: 'accept' });
  await until(() => mark.arena.game !== null && kim.arena.game !== null, both);
  for (let round = 1; round < 60 && kim.arena.ended() === null; round++) {
    for (const { arena } of [mark, kim]) {
      void arena.plan({ move: 'bite', aim: 'body', focus: false });
      void arena.plan({ move: 'leg', aim: 'body', focus: false }); // a second press changes nothing
    }
    await until(() => [mark, kim].every(({ seen }) => seen.filter((what) => what === 'round').length === round), both);
    for (const { watch } of [mark, kim]) watch();
  }
  const [mine, theirs] = [mark.arena.ended(), kim.arena.ended()];
  assert.deepEqual([mine?.you, mine?.foe], [theirs?.foe, theirs?.you]);
  mark.arena.press({ do: 'leave' });
  await until(() => !hall.ring.isFighting('mark') && hall.ring.view('mark').match === null, both);
  for (let i = 0; i < 10; i++) both();
  assert.deepEqual([mark.arena.game, mark.arena.isOn, mark.seen.filter((what) => what === 'enter' || what === 'rest')], [null, true, ['enter', 'rest']]);
  assert.deepEqual(mark.seen.filter((what) => !['enter', 'rest', 'round'].includes(what)), []); // no complaint on the way
});
check('a fight the server has forgotten is over, and says so', async () => {
  const hall = await start();
  const mark = await seated(hall, 'mark', animal('1', 'wolf'));
  await seated(hall, 'kim', animal('2', 'bison'));
  mark.arena.press({ do: 'battle' });
  await until(() => mark.arena.mine !== null, () => { mark.arena.tick(); });
  mark.arena.press({ do: 'rival', name: 'kim' }); // not here: the computer plays at once
  await until(() => mark.arena.game !== null, () => { mark.arena.tick(); });
  hall.clock.now += 10 * 60_000;
  hall.ring.tick(); // clears it away, as a restart would
  await until(() => mark.arena.game === null, () => { mark.arena.tick(); });
  assert.match(mark.seen.at(-1) ?? '', /server stopped/);
});
check('a move that never arrived can be chosen again', async () => {
  const hall = await start();
  const mark = await seated(hall, 'mark', animal('1', 'wolf'));
  await seated(hall, 'kim', animal('2', 'bison'));
  mark.arena.press({ do: 'battle' });
  await until(() => mark.arena.mine !== null, () => { mark.arena.tick(); });
  mark.arena.press({ do: 'rival', name: 'kim' });
  await until(() => mark.arena.game !== null, () => { mark.arena.tick(); });
  mark.line.isCut = true;
  await mark.arena.plan({ move: 'bite', aim: 'body', focus: false });
  assert.deepEqual([mark.arena.versus()?.waits, mark.seen.at(-1)], [false, 'the server does not answer. Try again']);
  mark.line.isCut = false;
  await mark.arena.plan({ move: 'bite', aim: 'body', focus: false });
  assert.equal(mark.seen.at(-1), 'round');
});

// ---------- animals that won ----------
// Plays on from a save as the page does, telling the winners of every step, until something is so.
type Life = { saved: Saved; game: Game; records: Records };
const playOn = (winners: Winners, from: Saved, isEnough: (life: Life) => boolean): Life => {
  winners.sit(from);
  let picks = 0;
  const { game, records } = relive(from, (_, now) => { picks += 1; winners.see(now, picks); });
  const life: Life = { saved: from, game, records };
  while (!isEnough(life)) {
    const action = life.game.scene.at === 'spoils' ? options(life.game)[0] : choose(life.game, life.saved.picks.length);
    assert.ok(action !== undefined);
    const [place, next] = [placeOf(life.game, action), onward(life.game, action, life.saved.gift, life.records)];
    life.records = tally(life.records, life.game, next);
    life.game = next;
    life.saved = savedAfter(life.saved, place, next, life.records);
    winners.see(life, life.saved.picks.length);
  }
  return life;
};
const hasWonAfter = (picks: number) => ({ game, saved }: Life): boolean => game.scene.at === 'won' && saved.picks.length > picks;
const drain = async (winners: Winners): Promise<void> => { for (let i = 0; i < 400 && winners.waiting('mark').length > 0; i++) await winners.tick('mark'); };
check('only the life that won is sent, not the ones before it, and the server believes it', async () => {
  const hall = await start();
  const { mine, link, line } = linked(hall, 'mark');
  await mine.enter('mark', 'secret', true);
  const stored = new Map<string, string>();
  const winners = new Winners(link, { recall: (key) => stored.get(key) ?? null, remember: (key, value) => { stored.set(key, value); } });
  const dead = playOn(winners, { seed: 5, before: NOTHING, picks: [] }, ({ game, saved }) => game.scene.at === 'lab' && saved.picks.length > 0);
  await asIron(async () => {
    const life = playOn(winners, { seed: 5, before: NOTHING, picks: [] }, hasWonAfter(0));
    assert.equal(winners.keyOf(), '5');
    const again = playOn(winners, life.saved, hasWonAfter(life.saved.picks.length)); // a second life in the same save
    const key = winners.keyOf();
    assert.notEqual(key, '5');
    line.isCut = true;
    winners.won('mark', again.saved, again);
    winners.won('mark', again.saved, again);
    assert.equal(winners.waiting('mark').length, 1);
    assert.equal(await winners.tick('mark'), false); // the server is away: it waits here
    winners.call('mark', key, 'rex');
    const [waiting] = winners.waiting('mark');
    assert.deepEqual([winners.waiting('mark').length, waiting?.name, (waiting?.life?.split(' ').length ?? 0) - 4], [1, 'rex', again.saved.picks.length - life.saved.picks.length - 1]);
    line.isCut = false;
    await drain(winners);
    assert.deepEqual((await hall.store.championsOf('mark')).map((each) => championFrom(each)).map((each) => [each?.key, each?.name]), [[key, 'rex']]);
    winners.call('mark', key, 'bruno'); // and another name later
    await drain(winners);
    assert.equal(championFrom((await hall.store.championsOf('mark'))[0])?.name, 'bruno');
    winners.won('mark', again.saved, again);
    const onItsWay = winners.tick('mark');
    winners.call('mark', key, 'tom'); // named while it was already on its way
    await onItsWay;
    await drain(winners);
    assert.equal(championFrom((await hall.store.championsOf('mark'))[0])?.name, 'tom');
  });
  assert.equal(dead.game.scene.at, 'lab');
});
check('an animal that could only be chosen for its star wins, and the server believes that too', async () => {
  const hall = await start();
  const { mine, link } = linked(hall, 'mark');
  await mine.enter('mark', 'secret', true);
  const stored = new Map<string, string>();
  const winners = new Winners(link, { recall: (key) => stored.get(key) ?? null, remember: (key, value) => { stored.set(key, value); } });
  const before = { ...NOTHING, records: { ...NOTHING.records, stars: starsFor(purebred('bison')) } };
  const born = options(relive({ seed: 8, before, picks: [] }).game).findIndex((action) => action.do === 'born' && action.genome.head === 'bison');
  assert.ok(born >= 0 && !options(relive({ seed: 8, before: NOTHING, picks: [] }).game).some((action) => action.do === 'born' && action.genome.head === 'bison'));
  await asIron(async () => {
    const life = playOn(winners, { seed: 8, before, picks: [born] }, hasWonAfter(1));
    winners.won('mark', life.saved, life);
    await drain(winners);
    assert.deepEqual((await hall.store.championsOf('mark')).map((each) => championFrom(each)?.genome.head), ['bison']);
  });
});
