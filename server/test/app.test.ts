/* eslint-disable no-await-in-loop -- one request after another is the point here */
import assert from 'node:assert/strict';
import { purebred } from '../../game/src/rules/creature.ts';
import { act, options } from '../../game/src/rules/game.ts';
import { Cloud, serverAt, TICKS } from '../../game/src/ui/cloud.ts';
import { linkTo } from '../../game/src/ui/link.ts';
import { NO_RECORDS } from '../../game/src/ui/records.ts';
import { NOTHING, placeOf, relive, write } from '../../game/src/ui/save.ts';
import type { Saved } from '../../game/src/ui/save.ts';
import { championFrom } from '../../game/src/versus/champion.ts';
import { LIMITS } from '../app.ts';
import { TRIES } from '../door.ts';
import { LONGEST_SAVE } from '../said.ts';
import { Memory, NAMES } from '../store.ts';
import { check, start, statusOf } from './hall.ts';
import { asIron, winning } from './lives.ts';

const saveOf = (seed: number, picks: readonly number[] = []): string => { const saved = { seed, before: NOTHING, picks }; const { game, records, pool } = relive(saved); return write(saved, game, records, pool); };
const sent = (save: string, revision = 0, mark = 'm1') => ({ save, revision, built: 5, mark });
const signedIn = async (name = 'mark') => {
  const hall = await start();
  const mine = hall.browser();
  assert.equal(await statusOf(mine.enter(name, 'secret', true)), 200);
  return { ...hall, mine, put: (body: object | string, player = name) => mine.ask('save', { player, body }) };
};

// ---------- passwords ----------
check('a new player makes a password, and only that password opens the name', async () => {
  const { browser, store } = await start();
  const [home, school] = [browser(), browser('2.2.2.2')];
  assert.deepEqual([(await home.ask('who', { player: 'mark' })).body, await statusOf(home.enter('mark', 'secret'))], [{ known: false }, 404]);
  assert.equal(await statusOf(home.enter('mark', 'secret', true)), 200);
  assert.deepEqual((await school.ask('who', { player: 'mark' })).body, { known: true });
  assert.deepEqual([await statusOf(school.enter('mark', 'Secret')), await statusOf(school.enter('mark', '')), await statusOf(school.ask('save', { player: 'mark' }))], [401, 400, 401]);
  assert.equal(await statusOf(school.enter('mark', 'other', true)), 409); // the name is taken
  assert.equal(school.cookies.size, 0);
  assert.deepEqual([await statusOf(school.enter('mark', 'secret')), await statusOf(school.ask('save', { player: 'mark' }))], [200, 404]); // in, and nothing saved yet
  assert.ok(!(await store.lockOf('mark') ?? '').includes('secret'));
});
check('the page cannot read the sign-in, no answer holds the password, and the sign-in of one name does not open another', async () => {
  const { browser } = await start();
  const mine = browser();
  const answer = await mine.raw('enter', { body: { name: 'mark', password: 'secret', isNew: true }, headers: { 'x-forwarded-proto': 'https' } });
  const [cookie] = answer.headers.getSetCookie();
  assert.ok(cookie !== undefined);
  for (const part of ['HttpOnly', 'SameSite=Strict', 'Secure', 'Path=/api']) assert.ok(cookie.includes(part), part);
  assert.ok(!(await answer.text()).includes('secret') && !cookie.includes('secret'));
  await browser('3.3.3.3').enter('kim', 'secret', true);
  assert.equal(await statusOf(mine.ask('save', { player: 'kim' })), 401);
  const [token = ''] = mine.cookies.values();
  assert.equal(await statusOf(browser().ask('save', { player: 'kim', headers: { cookie: `player_${Buffer.from('kim').toString('hex')}=${token}` } })), 401);
});
check('nobody can try passwords for ever, not even all at once, and a good one still counts afterwards', async () => {
  const { browser, clock } = await start();
  await browser().enter('mark', 'secret', true);
  const tries = await Promise.all(Array.from({ length: TRIES.wrong + 5 }, (_, i) => statusOf(browser(`5.5.5.${i}`).enter('mark', `guess ${i}`))));
  assert.deepEqual([tries.filter((status) => status === 401).length, tries.filter((status) => status === 429).length], [TRIES.wrong, 5]);
  assert.equal(await statusOf(browser().enter('mark', 'secret')), 429);
  clock.now += 10 * 60_000;
  for (let i = 0; i < TRIES.wrong + 2; i++) assert.equal(await statusOf(browser(`6.6.6.${i}`).enter('mark', 'secret')), 200);
});
check('only a name the game could have made, and only so many new ones from one address', async () => {
  const { browser, clock } = await start();
  for (const name of ['Mark', ' mark', 'm:k', 'a-name-too-long-for-it', '', '../mark']) assert.equal(await statusOf(browser().enter(name, 'secret', true)), 400, name);
  for (let i = 0; i < TRIES.names; i++) assert.equal(await statusOf(browser('a').enter(`p${i}`, 'secret', true)), 200);
  assert.deepEqual([await statusOf(browser('a').enter('one more', 'secret', true)), await statusOf(browser('b').enter('one more', 'secret', true))], [429, 200]);
  clock.now += 24 * 60 * 60_000;
  assert.equal(await statusOf(browser('a').enter('another', 'secret', true)), 200);
});
check('when there is no more room, those who are known go on', async () => {
  const { browser } = await start((now) => new Memory(now, 1));
  await browser().enter('mark', 'secret', true);
  assert.deepEqual([await statusOf(browser().enter('kim', 'secret', true)), await statusOf(browser().enter('mark', 'secret')), NAMES], [507, 200, 1000]);
});
check('a new name keeps the password and the save, and a deleted player is gone', async () => {
  const { mine, put, browser } = await signedIn();
  await put(sent(saveOf(1)));
  await browser().enter('kim', 'secret', true);
  assert.deepEqual([await statusOf(mine.ask('rename', { player: 'mark', body: { to: 'kim' } })), await statusOf(mine.ask('rename', { player: 'mark', body: { to: 'will' } }))], [409, 200]);
  assert.deepEqual([(await mine.ask('save', { player: 'will' })).body['save'], await statusOf(mine.ask('save', { player: 'mark' })), await statusOf(browser().enter('will', 'secret'))], [saveOf(1), 401, 200]);
  assert.equal(await statusOf(mine.ask('forget', { player: 'will', body: {} })), 200);
  assert.deepEqual([await statusOf(mine.ask('save', { player: 'will' })), (await mine.ask('who', { player: 'will' })).body], [401, { known: false }]);
});
check('no other page may send anything', async () => {
  const { mine } = await signedIn();
  for (const origin of ['https://other.example', 'null', '']) assert.equal(await statusOf(mine.ask('save', { player: 'mark', body: sent(saveOf(1)), headers: { origin } })), 403, origin);
  assert.equal(await statusOf(mine.ask('health')), 200);
});

// ---------- saves ----------
check('what is saved is there again, and a save that would write over a newer one is refused', async () => {
  const { mine, put } = await signedIn();
  assert.deepEqual(await put(sent(saveOf(1))), { status: 200, body: { revision: 1 } });
  assert.deepEqual(await mine.ask('save', { player: 'mark' }), { status: 200, body: { save: saveOf(1), revision: 1, built: 5, marks: ['m1'] } });
  await put(sent(saveOf(1, [0]), 1, 'm2'));
  assert.deepEqual(await put(sent(saveOf(1, [1]), 1, 'm3')), { status: 409, body: { save: saveOf(1, [0]), revision: 2, built: 5, marks: ['m2', 'm1'] } });
});
check('only a save is taken', async () => {
  const { mine, put } = await signedIn();
  const good = saveOf(1);
  for (const save of ['', 'hello', good.replace(' ', '\n'), `${good} <b>`, good.replace(' 0//', ' 0/<b>/'), `${good} x`, good.slice(3)]) assert.equal(await statusOf(put(sent(save))), 400, save);
  for (const body of ['', '{', 'null', '[]', { ...sent(good), revision: -1 }, { ...sent(good), revision: 1.5 }, { ...sent(good), built: 'x' }, { ...sent(good), mark: 'a,b' }, { save: good }]) assert.equal(await statusOf(put(body)), 400);
  assert.deepEqual([await statusOf(mine.ask('save', { player: 'mark' })), await statusOf(mine.ask('nothing', { player: 'mark' })), await statusOf(mine.ask('toString', { player: 'mark' }))], [404, 404, 404]);
});
check('whatever the game writes is taken, from the first move to the end of many lives', async () => {
  const { mine, clock } = await signedIn();
  const scenes = new Set<string>();
  for (let seed = 1; seed <= 12; seed++) {
    const picks: number[] = [];
    const player = `mark ${seed}`;
    await mine.enter(player, 'secret', true);
    const saved: Saved = { seed, before: { ...NOTHING, mixing: true, found: ['stink', 'chair'], beaten: ['wolf', 'gigantopithecus', 'mammoth'], records: { ...NO_RECORDS, lives: 900, fights: 9000 } }, picks };
    for (let revision = 0; revision < 25; revision++) {
      const { game, records, pool } = relive(saved);
      scenes.add(game.scene.at);
      const text = write(saved, game, records, pool);
      assert.equal(await statusOf(mine.ask('save', { player, body: sent(text, revision) })), 200, text);
      let now = game;
      for (let i = 0; i < 12; i++) {
        const action = options(now)[(picks.length * 7 + i + seed) % options(now).length];
        assert.ok(action !== undefined);
        picks.push(placeOf(now, action));
        now = act(now, action);
      }
    }
    clock.now += LIMITS.minute;
  }
  assert.ok(scenes.size > 3, [...scenes].join(' '));
});
check('a save from other rules is taken and handed back letter by letter', async () => {
  const { mine, put } = await signedIn();
  const now = saveOf(3, [0, 0, 0]);
  for (const [revision, version] of ['12-5', '20-1234567890', '999-1'].entries()) {
    const other = `${version}${now.slice(now.indexOf(' '))}`;
    assert.equal(await statusOf(put(sent(other, revision))), 200, version);
    assert.equal((await mine.ask('save', { player: 'mark' })).body['save'], other);
  }
});
const long = (times: number): string => `${saveOf(1)}${' 1'.repeat(times)}`;
check('no save is bigger than the limit, however it is sent', async () => {
  const { put } = await signedIn();
  assert.equal(await statusOf(put(sent(long(50_000)))), 200); // a very long life
  assert.equal(await statusOf(put(sent(long(LONGEST_SAVE / 2), 1))), 400);
  const answer = await statusOf(put(sent(long(LONGEST_SAVE * 5), 1))).catch(() => 'hung up');
  assert.ok(answer === 413 || answer === 'hung up', String(answer));
});
check('one player can only ask so often, and several on one address do not get in each other\'s way', async () => {
  const { mine, clock } = await signedIn();
  await mine.enter('kim', 'secret', true);
  let last = 0;
  for (let i = 0; i <= LIMITS.asks; i++) last = await statusOf(mine.ask('save', { player: 'mark' }));
  assert.deepEqual([last, await statusOf(mine.ask('save', { player: 'kim' }))], [429, 404]);
  clock.now += LIMITS.minute;
  assert.equal(await statusOf(mine.ask('save', { player: 'mark' })), 404);
});
check('the game itself, talking to it over the network: a second computer finds the same save', async () => {
  const { url, store, browser } = await signedIn();
  const real = globalThis.fetch;
  const computer = (text: string, cookie: string) => {
    const stored = new Map([['mark', text]]);
    const link = linkTo(url, () => assert.fail('not signed in'));
    const cloud = new Cloud(serverAt(link), { text: (name) => stored.get(name) ?? '', show: (name, save) => { stored.set(name, save); }, isResting: () => true, recall: (key) => stored.get(key) ?? null, remember: (key, value) => { stored.set(key, value); } }, 1);
    cloud.follow('mark');
    return { stored, sit: async () => {
      globalThis.fetch = async (at, init) => real(at, { ...init, headers: { ...Object.fromEntries(new Headers(init?.headers)), origin: url, cookie } }); // a browser does this itself
      try { for (let i = 0; i < TICKS; i++) await cloud.tick(text); } finally { globalThis.fetch = real; }
    } };
  };
  const cookieOf = async (): Promise<string> => { const each = browser(); await each.enter('mark', 'secret'); return [...each.cookies].map((pair) => pair.join('=')).join('; '); };
  const [home, school] = [computer(saveOf(1, [0, 0, 0]), await cookieOf()), computer(saveOf(2), await cookieOf())];
  await home.sit();
  await school.sit();
  assert.equal(school.stored.get('mark'), saveOf(1, [0, 0, 0]));
  assert.equal((await store.get('mark'))?.revision, 1); // nothing new was sent
});

// ---------- animals that won ----------
check('an animal that beat the game is kept as it was, once, with the name its player gave it', () => asIron(async () => {
  const { mine } = await signedIn();
  const { life, game } = winning(3);
  assert.ok(game.scene.at === 'won');
  const { genome, mutations, xp, meals } = game.scene.self.creature;
  for (let i = 0; i < 2; i++) assert.deepEqual(await mine.ask('won', { player: 'mark', body: { life, name: 'bruno' } }), { status: 200, body: { key: '3' } });
  const listed = async (): Promise<readonly unknown[]> => { const { mine: kept } = (await mine.ask('stable', { player: 'mark' })).body; const list: readonly unknown[] = Array.isArray(kept) ? kept : []; return list; };
  assert.deepEqual((await listed()).map((each) => championFrom(each)), [{ key: '3', name: 'bruno', level: 6, genome, mutations, xp, meals }]);
  assert.ok(mutations.length > 0 && Object.values(xp).some((kills) => kills > 5));
  assert.deepEqual([await statusOf(mine.ask('call', { player: 'mark', body: { key: '3', name: 'rex' } })), await statusOf(mine.ask('call', { player: 'mark', body: { key: '3', name: '<b>' } })), championFrom((await listed())[0])?.name], [200, 400, 'rex']);
}));
check('an animal that did not win, or that the page made up, is refused', () => asIron(async () => {
  const { mine } = await signedIn();
  const { life } = winning(3);
  const pieces = life.split(' ');
  const won = (body: object): Promise<number> => statusOf(mine.ask('won', { player: 'mark', body }));
  assert.equal(await won({ life: pieces.slice(0, -1).join(' '), name: '' }), 422); // one blow short
  assert.equal(await won({ life: [...pieces.slice(0, 1), '4', ...pieces.slice(2)].join(' '), name: '' }), 422); // other dice
  assert.equal(await won({ life: `20-5 ${pieces.slice(1).join(' ')}`, name: '' }), 422); // other rules
  assert.equal(await won({ life, name: 'BAD' }), 400);
  assert.equal(await won({ life: JSON.stringify({ genome: purebred('mammoth') }), name: '' }), 400);
  assert.deepEqual((await mine.ask('stable', { player: 'mark' })).body['mine'], []);
}));
