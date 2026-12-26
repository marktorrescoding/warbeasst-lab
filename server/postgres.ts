import { Pool } from 'pg';
import { MARKS, MOST, NAMES, OLDER } from './store.ts';
import type { Kept, Outcome, Owned, Sent, Store } from './store.ts';

// The same as Memory, in any Postgres.
const TABLES = [
  `create table if not exists players (name text primary key, lock text not null, since timestamptz not null default now())`,
  `create table if not exists sign_ins (token text primary key, name text not null references players (name) on update cascade on delete cascade, at timestamptz not null default now())`,
  `create table if not exists saves (
    name text primary key references players (name) on update cascade on delete cascade, save text not null, built bigint not null, revision integer not null, marks text not null, changed timestamptz not null default now()
  )`,
  `create table if not exists older_saves (
    name text not null references players (name) on update cascade on delete cascade, revision integer not null, save text not null, kept timestamptz not null default now(), primary key (name, revision)
  )`,
  `create table if not exists champions (
    id bigint generated always as identity primary key, name text not null references players (name) on update cascade on delete cascade, key text not null, animal jsonb not null, unique (name, key)
  )`,
];
type Value = string | number;
type Answer = { readonly rows: readonly unknown[]; readonly changed: number };
export type Ask = (text: string, values?: readonly Value[]) => Promise<Answer>;
export type Database = { readonly ask: Ask; readonly together: <Result>(job: (ask: Ask) => Promise<Result>) => Promise<Result> }; // together: all of it or nothing

const fieldsOf = (row: unknown): Readonly<Record<string, unknown>> => (typeof row === 'object' && row !== null ? { ...row } : {});
const text = (row: unknown, field: string): string => { const value = fieldsOf(row)[field]; return typeof value === 'string' || typeof value === 'number' ? String(value) : ''; };
const keptIn = (row: unknown): Kept => ({ save: text(row, 'save'), built: Number(text(row, 'built')), revision: Number(text(row, 'revision')), marks: text(row, 'marks').split(',') }); // a bigint may come as text
const ROW = 'select save, built, revision, marks from saves where name = $1';

const replace = async (ask: Ask, name: string, sent: Sent): Promise<Outcome> => {
  await ask('select name from players where name = $1 for update', [name]); // one save at a time for each player, also the first
  const { rows: [row] } = await ask(ROW, [name]);
  if (row === undefined) {
    await ask('insert into saves (name, save, built, revision, marks) values ($1, $2, $3, $4, $5)', [name, sent.save, sent.built, sent.revision + 1, sent.mark]);
    return { revision: sent.revision + 1 };
  }
  const now = keptIn(row);
  if (now.revision !== sent.revision) return { instead: now };
  await ask(
    "insert into older_saves (name, revision, save) select $1::text, $2::integer, $3::text where not exists (select 1 from older_saves where name = $1::text and kept > now() - $4::double precision * interval '1 millisecond')",
    [name, now.revision, now.save, OLDER.apart],
  );
  await ask('delete from older_saves where name = $1 and revision not in (select revision from older_saves where name = $1 order by kept desc, revision desc limit $2)', [name, OLDER.most]);
  await ask('update saves set save = $2, built = $3, revision = $4, marks = $5, changed = now() where name = $1', [name, sent.save, sent.built, sent.revision + 1, [sent.mark, ...now.marks].slice(0, MARKS).join(',')]);
  return { revision: sent.revision + 1 };
};

const isDouble = (error: unknown): boolean => fieldsOf(error)['code'] === '23505' || (error instanceof Error && 'code' in error && error.code === '23505');
export const storeIn = async ({ ask, together }: Database): Promise<Store> => {
  for (const table of TABLES) await ask(table); // eslint-disable-line no-await-in-loop -- each needs the one before it
  return {
    lockOf: async (name) => { const { rows: [row] } = await ask('select lock from players where name = $1', [name]); return row === undefined ? null : text(row, 'lock'); },
    enroll: async (name, lock) => {
      const { changed } = await ask('insert into players (name, lock) select $1::text, $2::text where (select count(*) from players) < $3::bigint on conflict (name) do nothing', [name, lock, NAMES]);
      if (changed === 1) return 'done';
      return (await ask('select 1 as one from players where name = $1', [name])).rows.length > 0 ? 'taken' : 'full';
    },
    rename: async (from, to) => {
      try {
        return (await ask('update players set name = $2 where name = $1', [from, to])).changed === 1;
      } catch (error) {
        if (isDouble(error)) return false;
        throw error;
      }
    },
    relock: async (name, lock) => {
      await ask('delete from sign_ins where name = $1', [name]);
      return (await ask('update players set lock = $2 where name = $1', [name, lock])).changed === 1;
    },
    forget: async (name) => { await ask('delete from players where name = $1', [name]); },
    signIn: async (name, token) => {
      await ask('insert into sign_ins (token, name) values ($1, $2)', [token, name]);
      await ask('delete from sign_ins where name = $1 and token not in (select token from sign_ins where name = $1 order by at desc limit $2)', [name, MOST.signIns]);
    },
    whose: async (token) => { const { rows: [row] } = await ask('select name from sign_ins where token = $1', [token]); return row === undefined ? null : text(row, 'name'); },
    get: async (name) => { const { rows: [row] } = await ask(ROW, [name]); return row === undefined ? null : keptIn(row); },
    put: (name, sent) => together((each) => replace(each, name, sent)),
    keep: async (name, champion) => {
      await ask('insert into champions (name, key, animal) values ($1, $2, $3::jsonb) on conflict (name, key) do nothing', [name, champion.key, JSON.stringify(champion)]);
      await ask('delete from champions where name = $1 and id not in (select id from champions where name = $1 order by id desc limit $2)', [name, MOST.champions]);
    },
    call: async (name, key, called) => (await ask("update champions set animal = jsonb_set(animal, '{name}', to_jsonb($3::text)) where name = $1 and key = $2", [name, key, called])).changed === 1,
    championsOf: async (name) => (await ask('select animal from champions where name = $1 order by id desc', [name])).rows.map((row) => fieldsOf(row)['animal']),
    latest: async () => (await ask('select name, animal from champions where id in (select max(id) from champions group by name) order by id desc limit $1', [MOST.rivals])).rows.map((row): Owned => ({ player: text(row, 'name'), animal: fieldsOf(row)['animal'] })),
  };
};

const askOn = (client: Pick<Pool, 'query'>): Ask => async (words, values = []) => {
  const { rows, rowCount } = await client.query<Record<string, unknown>>(words, [...values]);
  return { rows, changed: rowCount ?? 0 };
};
export const postgres = async (address: string): Promise<Store> => {
  const pool = new Pool({ connectionString: address, max: 5, connectionTimeoutMillis: 20_000 });
  pool.on('error', (error) => { console.error('database:', error.message); }); // a sleeping database hangs up on idle connections
  return storeIn({
    ask: askOn(pool),
    together: async (job) => {
      const client = await pool.connect();
      try {
        await client.query('begin');
        const result = await job(askOn(client));
        await client.query('commit');
        return result;
      } catch (error) {
        await client.query('rollback');
        throw error;
      } finally {
        client.release();
      }
    },
  });
};
