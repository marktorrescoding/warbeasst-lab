/* eslint-disable no-await-in-loop -- one request after another is the point here */
import assert from 'node:assert/strict';
import { purebred } from '../../game/src/rules/creature.ts';
import { fightPlans } from '../../game/src/rules/game.ts';
import type { SpeciesId } from '../../game/src/rules/species.ts';
import { creatureOf } from '../../game/src/versus/champion.ts';
import type { Champion } from '../../game/src/versus/champion.ts';
import { mirror, playRound, startDuel } from '../../game/src/versus/duel.ts';
import type { Live, Match } from '../../game/src/versus/wire.ts';
import { pick } from '../../game/src/rules/rng.ts';
import { AREA_IDS } from '../../game/src/rules/species.ts';
import { SPANS } from '../ring.ts';
import { check, start, statusOf } from './hall.ts';

const animal = (key: string, id: SpeciesId, name = ''): Champion => ({ key, name, level: 6, genome: purebred(id), mutations: ['club'], xp: { bite: 5, leg: 5, body: 5, call: 0, special: 0, guard: 0 }, meals: 0 });
const BITE = { move: 'bite', aim: 'body', focus: false } as const;
const SEED = 7;
const isLive = (body: object): body is Live => 'version' in body && 'match' in body;

// Two players with an animal each, both with the page open.
const arena = async () => {
  const hall = await start(undefined, SEED);
  const page = async (name: string, champion: Champion) => {
    const mine = hall.browser(name);
    await mine.enter(name, 'secret', true);
    await hall.store.keep(name, champion);
    hall.ring.see(name); // the page is open
    const live = async (): Promise<Live> => { const { body } = await mine.ask('live?after=-1', { player: name }); assert.ok(isLive(body)); return body; };
    const act = (body: object): Promise<number> => statusOf(mine.ask('act', { player: name, body }));
    const match = async (): Promise<Match> => { const { match: now } = await live(); assert.ok(now); return now; };
    const plan = async (made: object = BITE): Promise<number> => { const { id, round } = await match(); return act({ do: 'plan', id, round, plan: made }); };
    return { ...mine, live, act, match, plan, isHere: () => { hall.ring.see(name); } };
  };
  const [mark, kim] = [await page('mark', animal('1', 'wolf', 'bruno')), await page('kim', animal('2', 'bison'))];
  return { ...hall, mark, kim };
};
const begun = async () => {
  const all = await arena();
  assert.equal(await all.mark.act({ do: 'ask', to: 'kim', key: '1' }), 200);
  assert.equal(await all.kim.act({ do: 'accept', from: 'mark', key: '2' }), 200);
  return all;
};

check('one asks, the other says yes, and both see the same fight, each from their own side', async () => {
  const { mark, kim } = await arena();
  await mark.act({ do: 'ask', to: 'kim', key: '1' });
  assert.deepEqual([(await mark.live()).asking, (await kim.live()).asked], [{ to: 'kim', said: 'waiting' }, { from: 'mark' }]);
  await kim.act({ do: 'accept', from: 'mark', key: '2' });
  const [mine, theirs] = [await mark.match(), await kim.match()];
  assert.deepEqual([mine.sides.you, mine.sides.foe], [{ player: 'mark', animal: 'bruno', level: 6, computer: false }, { player: 'kim', animal: '', level: 6, computer: false }]);
  assert.deepEqual([theirs.sides.you, theirs.sides.foe, theirs.fight], [mine.sides.foe, mine.sides.you, mirror(mine.fight)]);
  assert.deepEqual([mine.fight.you.hp, mine.fight.foe.hp, mine.fight.you.creature.genome.body, mine.winner], [1, 1, 'wolf', null]);
  assert.deepEqual([(await mark.live()).asking, (await kim.live()).asked], [null, null]);
});
check('a round is played when both have chosen, and it is the round the rules play with the same dice', async () => {
  const { mark, kim } = await begun();
  const dice = { seed: SEED };
  pick(dice, AREA_IDS); // where they fight
  pick(dice, [true, false]);
  let own = startDuel(dice, creatureOf(animal('1', 'wolf')), creatureOf(animal('2', 'bison')));
  for (let round = 0; round < 40 && (await mark.match()).winner === null; round++) {
    const before = await mark.match();
    assert.deepEqual(before.fight, own);
    const plans = { you: fightPlans(own)[round % 5] ?? BITE, foe: fightPlans(mirror(own))[(round * 3) % 7] ?? BITE };
    assert.equal(await mark.plan(plans.you), 200);
    const waiting = await kim.match();
    assert.deepEqual([waiting.round, waiting.chosen, waiting.fight, waiting.events], [round, { you: false, foe: true }, mirror(before.fight), (await kim.match()).events]);
    assert.ok(!JSON.stringify(waiting).includes(JSON.stringify(plans.you)) || JSON.stringify(plans.you).includes('"bite"')); // the other page hears that, not what
    assert.equal(await kim.plan(plans.foe), 200);
    const { fight, events } = playRound(dice, own, plans);
    own = fight;
    const after = await mark.match();
    assert.deepEqual([after.round, after.fight, after.events], [round + 1, fight, events]);
  }
  const [mine, theirs] = [await mark.match(), await kim.match()];
  assert.ok(mine.winner !== null && theirs.winner !== null && mine.winner !== theirs.winner);
});
check('a page that makes something up is refused: a move it does not have, a round that is over, an animal that is not its own', async () => {
  const { mark, kim, browser } = await begun();
  const { id, round } = await mark.match();
  for (const plan of [{ ...BITE, move: 'fly' }, { ...BITE, aim: 'wallet' }, { ...BITE, focus: 1 }, { ...BITE, move: 'guard', focus: true }, null, { move: 'bite' }]) assert.equal(await mark.act({ do: 'plan', id, round, plan }), 400, JSON.stringify(plan));
  for (const [i, r] of [[id + 1, round], [id, round + 1], [id, round - 1]]) assert.equal(await mark.act({ do: 'plan', id: i, round: r, plan: BITE }), r === -1 ? 400 : 409);
  assert.equal(await mark.plan(), 200);
  assert.equal(await mark.plan({ ...BITE, move: 'leg' }), 409); // no second thoughts
  assert.deepEqual([(await mark.match()).round, await kim.plan(), (await mark.match()).round], [0, 200, 1]);
  const zed = browser('zed');
  await zed.enter('zed', 'secret', true);
  assert.deepEqual([await statusOf(zed.ask('act', { player: 'zed', body: { do: 'ask', to: 'mark', key: '1' } })), await statusOf(zed.ask('act', { player: 'zed', body: { do: 'plan', id, round: 1, plan: BITE } }))], [400, 409]);
  for (const body of [{}, { do: 'win' }, { do: 'ask' }, { do: 'ask', to: 'mark', key: 'x' }, { do: 'toString' }]) assert.equal(await statusOf(zed.ask('act', { player: 'zed', body })), 400);
});
check('nobody hears of the dice, or of what the computer is up to', async () => {
  const { mark, clock, ring } = await begun();
  clock.now += SPANS.away + 1;
  mark.isHere();
  ring.tick();
  const text = JSON.stringify((await mark.ask('live?after=-1', { player: 'mark' })).body);
  assert.ok(!text.includes('seed') && !text.includes('dice'));
  assert.equal((await mark.match()).fight.intent.move, 'bite');
  assert.equal(new Set(text.match(/"intent":\{[^}]*\}/g)).size, 1);
});
check('the computer plays for whoever is gone, and stops when they are back', async () => {
  const { mark, kim, clock, ring } = await begun();
  clock.now += SPANS.away + 1;
  mark.isHere();
  assert.equal((await mark.match()).sides.foe.computer, true);
  assert.equal(await mark.plan(), 200);
  assert.equal((await mark.match()).round, 1); // no wait
  assert.equal((await kim.match()).round, 1);
  assert.equal((await mark.match()).sides.foe.computer, false);
  await mark.plan();
  ring.tick();
  assert.deepEqual([(await mark.match()).round, await kim.plan(), (await mark.match()).round], [1, 200, 2]);
});
check('whoever leaves is free again, and the other one fights on to the end against the computer', async () => {
  const { mark, kim, ring } = await begun();
  assert.deepEqual([await kim.act({ do: 'leave' }), (await kim.live()).match, ring.isFighting('kim'), ring.isFighting('mark')], [200, null, false, true]);
  while ((await mark.match()).winner === null) assert.equal(await mark.plan(), 200);
  assert.equal(await mark.act({ do: 'leave' }), 200);
  assert.deepEqual([(await mark.live()).match, ring.isFighting('mark')], [null, false]);
});
check('whoever takes too long gets a move from the computer, and a round never waits for ever', async () => {
  const { mark, kim, clock, ring } = await begun();
  await mark.plan();
  clock.now += SPANS.turn - 1000;
  for (const each of [mark, kim]) each.isHere();
  ring.tick();
  assert.deepEqual([(await kim.match()).round, (await kim.match()).left], [0, 1]);
  clock.now += 1000;
  for (const each of [mark, kim]) each.isHere();
  ring.tick();
  assert.deepEqual([(await kim.match()).round, (await kim.match()).left], [1, SPANS.turn / 1000]);
});
check('somebody who is not there is played by the computer at once, and never hears of it', async () => {
  const { mark, kim, clock } = await arena();
  clock.now += SPANS.away + 1;
  assert.equal(await mark.act({ do: 'ask', to: 'kim', key: '1' }), 200);
  assert.deepEqual((await mark.live()).asking, { to: 'kim', said: 'gone' });
  assert.equal(await mark.act({ do: 'computer', to: 'kim', key: '1' }), 200);
  assert.equal((await mark.match()).sides.foe.computer, true);
  assert.deepEqual([(await kim.live()).match, (await kim.live()).asked, await kim.act({ do: 'ask', to: 'mark', key: '2' }), (await kim.live()).asking], [null, null, 200, { to: 'mark', said: 'gone' }]);
});
check('a no, silence and a second thought all reach the other one', async () => {
  const { mark, kim, clock, ring } = await arena();
  await mark.act({ do: 'ask', to: 'kim', key: '1' });
  assert.deepEqual([await kim.act({ do: 'refuse', from: 'mark' }), (await mark.live()).asking, (await kim.live()).asked], [200, { to: 'kim', said: 'no' }, null]);
  await mark.act({ do: 'ask', to: 'kim', key: '1' });
  await mark.act({ do: 'drop' });
  assert.deepEqual([(await mark.live()).asking, (await kim.live()).asked, await kim.act({ do: 'accept', from: 'mark', key: '2' })], [null, null, 409]);
  await mark.act({ do: 'ask', to: 'kim', key: '1' });
  clock.now += SPANS.answer;
  for (const each of [mark, kim]) each.isHere();
  ring.tick();
  assert.deepEqual([(await mark.live()).asking, (await kim.live()).asked], [{ to: 'kim', said: 'silent' }, null]);
  await kim.act({ do: 'ask', to: 'mark', key: '2' }); // and when both ask, they fight
  await mark.act({ do: 'ask', to: 'kim', key: '1' });
  assert.equal((await kim.match()).sides.foe.player, 'mark');
});
check('a page that waits for news gets it the moment it happens', async () => {
  const { mark, kim } = await arena();
  const { version } = await kim.live();
  const news = kim.ask(`live?after=${version}`, { player: 'kim' });
  await new Promise((resolve) => { setTimeout(resolve, 100); });
  const began = Date.now();
  await mark.act({ do: 'ask', to: 'kim', key: '1' });
  const { body } = await news;
  assert.ok(isLive(body) && Date.now() - began < 1000);
  assert.deepEqual(body.asked, { from: 'mark' });
});
check('the list shows who is there first, each with their latest animal, and never yourself', async () => {
  const { mark, store, browser, clock } = await arena();
  const zed = browser('zed');
  await zed.enter('zed', 'secret', true);
  assert.deepEqual((await zed.ask('stable', { player: 'zed' })).body['mine'], []);
  await store.keep('zed', animal('5', 'cat', 'tom'));
  await store.keep('zed', animal('6', 'dog', 'rex'));
  await store.keep('kim', animal('7', 'cat')); // the newest animal of all, but its player is gone
  clock.now += SPANS.away + 1;
  mark.isHere();
  const { rivals } = (await zed.ask('stable', { player: 'zed' })).body;
  assert.ok(Array.isArray(rivals));
  assert.deepEqual(rivals.map((each: { name: string; here: string; animal: Champion }) => [each.name, each.here, each.animal.key]), [['mark', 'here', '1'], ['kim', 'away', '7']]);
});
check('fights that nobody ends are cleared away', async () => {
  const { mark, clock, ring } = await begun();
  clock.now += SPANS.over;
  ring.tick();
  assert.deepEqual([(await mark.live()).match, ring.isFighting('mark')], [null, false]);
});
