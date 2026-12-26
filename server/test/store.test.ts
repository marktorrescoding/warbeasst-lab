/* eslint-disable no-await-in-loop -- one after another is the point here */
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { purebred } from '../../game/src/rules/creature.ts';
import { championFrom } from '../../game/src/versus/champion.ts';
import type { Champion } from '../../game/src/versus/champion.ts';
import { storeIn } from '../postgres.ts';
import type { Ask } from '../postgres.ts';
import { MARKS, Memory, MOST, OLDER } from '../store.ts';
import type { Store } from '../store.ts';
import { check } from './hall.ts';

// The same questions to the one in memory and to a real Postgres, which here runs inside this test.
const askOn = (client: Pick<PGlite, 'query'>): Ask => async (text, values = []) => { const { rows, affectedRows = 0 } = await client.query(text, [...values]); return { rows, changed: affectedRows }; };
const inPostgres = async (): Promise<{ readonly store: Store; readonly ask: Ask }> => {
  const base = new PGlite();
  const ask = askOn(base);
  return { ask, store: await storeIn({ ask, together: (job) => base.transaction((client) => job(askOn(client))) }) };
};
const animal = (key: string, name = ''): Champion => ({ key, name, level: 6, genome: purebred('wolf'), mutations: ['club'], xp: { bite: 3, leg: 0, body: 0, call: 0, special: 0, guard: 0 }, meals: 2 });
const sent = (save: string, revision = 0, mark = `m${revision}`) => ({ save, revision, built: 1_766_000_000_000, mark });
const both = async (body: (store: Store) => Promise<void>): Promise<void> => {
  await body(new Memory());
  await body((await inPostgres()).store);
};
const namesOf = async (store: Store, player: string): Promise<(string | undefined)[]> => (await store.championsOf(player)).map((each) => championFrom(each)?.name);

check('a player is there once, with a password and any number of sign-ins', () => both(async (store) => {
  assert.deepEqual([await store.lockOf('mark'), await store.enroll('mark', 'a:b'), await store.enroll('mark', 'c:d'), await store.lockOf('mark')], [null, 'done', 'taken', 'a:b']);
  for (let i = 0; i < MOST.signIns + 3; i++) await store.signIn('mark', `token ${i}`);
  assert.deepEqual([await store.whose('token 22'), await store.whose('token 5'), await store.whose('token x')], ['mark', 'mark', null]);
}));
check('a forgotten password is replaced, and whoever was signed in has to use the new one', () => both(async (store) => {
  await store.enroll('mark', 'a:b');
  await store.signIn('mark', 'token');
  await store.put('mark', sent('one'));
  assert.deepEqual([await store.relock('mark', 'c:d'), await store.relock('nobody', 'c:d'), await store.lockOf('mark'), await store.whose('token'), (await store.get('mark'))?.save], [true, false, 'c:d', null, 'one']);
}));
check('a save is only replaced by whoever saw it', () => both(async (store) => {
  await store.enroll('mark', 'a:b');
  assert.equal(await store.get('mark'), null);
  assert.deepEqual(await store.put('mark', sent('one')), { revision: 1 });
  assert.deepEqual(await store.put('mark', sent('two', 1)), { revision: 2 });
  assert.deepEqual(await store.put('mark', sent('other', 1, 'x')), { instead: { save: 'two', revision: 2, built: 1_766_000_000_000, marks: ['m1', 'm0'] } });
  for (let i = 2; i < MARKS + 5; i++) await store.put('mark', sent('more', i));
  assert.equal((await store.get('mark'))?.marks.length, MARKS);
}));
check('animals that won are kept once, the latest first, and can be given a name', () => both(async (store) => {
  for (const name of ['mark', 'kim', 'zed']) await store.enroll(name, 'a:b');
  await store.keep('mark', animal('1'));
  await store.keep('kim', animal('1', 'fluffy')); // the same number, somebody else's
  await store.keep('mark', animal('2', 'bruno'));
  await store.keep('mark', animal('2', 'again'));
  assert.deepEqual(await namesOf(store, 'mark'), ['bruno', '']);
  assert.deepEqual([await store.call('mark', '1', "o'mo"), await store.call('mark', '9', 'x'), await namesOf(store, 'mark'), await namesOf(store, 'kim')], [true, false, ['bruno', "o'mo"], ['fluffy']]);
  assert.deepEqual(championFrom((await store.championsOf('mark'))[0]), animal('2', 'bruno'));
  assert.deepEqual((await store.latest()).map(({ player, animal: each }) => [player, championFrom(each)?.key]), [['mark', '2'], ['kim', '1']]);
  for (let i = 3; i < MOST.champions + 5; i++) await store.keep('mark', animal(String(i)));
  assert.equal((await store.championsOf('mark')).length, MOST.champions);
}));
check('a new name takes everything along, and a forgotten player leaves nothing', () => both(async (store) => {
  for (const name of ['mark', 'kim']) await store.enroll(name, 'a:b');
  await store.signIn('mark', 'token');
  await store.put('mark', sent('one'));
  await store.put('mark', sent('two', 1));
  await store.keep('mark', animal('1', 'bruno'));
  assert.deepEqual([await store.rename('mark', 'kim'), await store.rename('nobody', 'x'), await store.rename('mark', 'will')], [false, false, true]);
  assert.deepEqual([await store.lockOf('mark'), await store.whose('token'), (await store.get('will'))?.save, await namesOf(store, 'will')], [null, 'will', 'two', ['bruno']]);
  await store.forget('will');
  assert.deepEqual([await store.lockOf('will'), await store.whose('token'), await store.get('will'), await store.championsOf('will')], [null, null, null, []]);
}));
check('older saves are kept, one an hour, and no more than ten', async () => {
  const clock = { now: 0 };
  const store = new Memory(() => clock.now);
  await store.enroll('mark', 'a:b');
  for (let i = 0; i < 40; i++, clock.now += OLDER.apart / 2) await store.put('mark', sent('one', i));
  const revisions = store.older('mark').map(({ revision }) => revision);
  assert.equal(revisions.length, OLDER.most);
  assert.ok(revisions.every((revision, i) => i === 0 || (revisions[i - 1] ?? 0) - revision === 2), revisions.join(' '));
  const { store: real, ask } = await inPostgres();
  await real.enroll('mark', 'a:b');
  for (let i = 0; i < 40; i++) {
    await real.put('mark', sent('one', i));
    await ask("update older_saves set kept = kept - interval '31 minutes'");
  }
  assert.equal((await ask('select revision from older_saves')).rows.length, OLDER.most);
});
check('there is room for so many players and no more', async () => {
  const small = new Memory(Date.now, 1);
  assert.deepEqual([await small.enroll('a', 'x'), await small.enroll('b', 'x'), await small.enroll('a', 'x')], ['done', 'full', 'taken']);
  const { store, ask } = await inPostgres();
  await ask("insert into players (name, lock) select 'p' || i, 'x' from generate_series(1, 1000) i");
  assert.deepEqual([await store.enroll('b', 'x'), await store.enroll('p1', 'x')], ['full', 'taken']);
});
check('starting again finds everything as it was', async () => {
  const base = new PGlite();
  const ask = askOn(base);
  const open = (): Promise<Store> => storeIn({ ask, together: (job) => job(ask) });
  await (await open()).enroll('mark', 'a:b');
  assert.equal(await (await open()).lockOf('mark'), 'a:b');
});
