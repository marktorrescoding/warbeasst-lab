import type { Champion } from '../game/src/versus/champion.ts';

// What is kept for good: the players, their saves, and their animals that won.
export type Kept = { readonly save: string; readonly built: number; readonly revision: number; readonly marks: readonly string[] };
export type Sent = { readonly save: string; readonly built: number; readonly revision: number; readonly mark: string };
export type Outcome = { readonly revision: number } | { readonly instead: Kept }; // instead: it was not the one to replace
export type Owned = { readonly player: string; readonly animal: unknown }; // as it was stored. The rules may have changed since, so whoever reads it checks it
export type Store = {
  readonly lockOf: (name: string) => Promise<string | null>; // the hash of the password, or nobody by that name
  readonly enroll: (name: string, lock: string) => Promise<'done' | 'taken' | 'full'>;
  readonly rename: (from: string, to: string) => Promise<boolean>; // false: somebody has that name
  readonly relock: (name: string, lock: string) => Promise<boolean>; // a new password, and nobody is signed in with the old one
  readonly forget: (name: string) => Promise<void>; // and everything that is theirs
  readonly signIn: (name: string, token: string) => Promise<void>; // token: the hash of it
  readonly whose: (token: string) => Promise<string | null>;
  readonly get: (name: string) => Promise<Kept | null>;
  readonly put: (name: string, sent: Sent) => Promise<Outcome>;
  readonly keep: (name: string, champion: Champion) => Promise<void>; // the same one twice stays one
  readonly call: (name: string, key: string, called: string) => Promise<boolean>; // gives an animal its name. false: there is none
  readonly championsOf: (name: string) => Promise<readonly unknown[]>; // the latest first
  readonly latest: () => Promise<readonly Owned[]>; // the latest one of every player, the latest player first
};

export const OLDER = { most: 10, apart: 60 * 60 * 1000 } as const; // the game saves all the time, so an older save is only kept once an hour
export const MARKS = 20;
export const NAMES = 1000; // in all, so that nobody can fill the database
export const MOST = { champions: 100, signIns: 20, rivals: 60 } as const; // for each player, and on the list of others

type Older = { readonly save: string; readonly revision: number; readonly at: number };
type Person = { lock: string; save: Kept | null; older: readonly Older[]; tokens: readonly string[]; champions: readonly Champion[]; won: number };
const answer = <Value>(value: Value): Promise<Value> => Promise.resolve(value);
// In memory: for the tests, and for trying things out without a database.
export class Memory implements Store {
  readonly #people = new Map<string, Person>();
  readonly #now: () => number;
  readonly #names: number;
  #wins = 0;
  constructor(now = Date.now, most = NAMES) { [this.#now, this.#names] = [now, most]; }

  readonly lockOf: Store['lockOf'] = (name) => answer(this.#people.get(name)?.lock ?? null);
  readonly enroll: Store['enroll'] = (name, lock) => {
    if (this.#people.has(name)) return answer('taken');
    if (this.#people.size >= this.#names) return answer('full');
    this.#people.set(name, { lock, save: null, older: [], tokens: [], champions: [], won: 0 });
    return answer('done');
  };
  readonly rename: Store['rename'] = (from, to) => {
    const person = this.#people.get(from);
    if (person === undefined || this.#people.has(to)) return answer(false);
    this.#people.delete(from);
    this.#people.set(to, person);
    return answer(true);
  };
  readonly relock: Store['relock'] = (name, lock) => {
    const person = this.#people.get(name);
    if (person === undefined) return answer(false);
    Object.assign(person, { lock, tokens: [] });
    return answer(true);
  };
  readonly forget: Store['forget'] = (name) => { this.#people.delete(name); return Promise.resolve(); };
  readonly signIn: Store['signIn'] = (name, token) => {
    const person = this.#person(name);
    person.tokens = [token, ...person.tokens].slice(0, MOST.signIns);
    return Promise.resolve();
  };
  readonly whose: Store['whose'] = (token) => answer([...this.#people].find(([, { tokens }]) => tokens.includes(token))?.[0] ?? null);
  readonly get: Store['get'] = (name) => answer(this.#people.get(name)?.save ?? null);
  readonly put: Store['put'] = (name, { save, built, revision, mark }) => {
    const person = this.#person(name);
    const now = person.save;
    if (now !== null && now.revision !== revision) return answer({ instead: now });
    if (now !== null) this.#shelve(person, now);
    person.save = { save, built, revision: revision + 1, marks: [mark, ...now?.marks ?? []].slice(0, MARKS) };
    return answer({ revision: revision + 1 });
  };
  readonly keep: Store['keep'] = (name, champion) => {
    const person = this.#person(name);
    if (person.champions.some(({ key }) => key === champion.key)) return Promise.resolve();
    person.champions = [champion, ...person.champions].slice(0, MOST.champions);
    person.won = ++this.#wins;
    return Promise.resolve();
  };
  readonly call: Store['call'] = (name, key, called) => {
    const person = this.#person(name);
    if (!person.champions.some((each) => each.key === key)) return answer(false);
    person.champions = person.champions.map((each) => (each.key === key ? Object.assign({}, each, { name: called }) : each));
    return answer(true);
  };
  readonly championsOf: Store['championsOf'] = (name) => answer(this.#people.get(name)?.champions ?? []);
  readonly latest: Store['latest'] = () => answer([...this.#people].toSorted(([, a], [, b]) => b.won - a.won).flatMap(([player, { champions }]) => champions.slice(0, 1).map((animal) => ({ player, animal }))).slice(0, MOST.rivals));

  older(name: string): readonly Older[] { return this.#people.get(name)?.older ?? []; }
  #person(name: string): Person {
    const person = this.#people.get(name);
    if (person === undefined) throw new Error('nobody by that name');
    return person;
  }
  #shelve(person: Person, { save, revision }: Kept): void {
    const [last] = person.older;
    if (last !== undefined && this.#now() - last.at < OLDER.apart) return;
    person.older = [{ save, revision, at: this.#now() }, ...person.older].slice(0, OLDER.most);
  }
}
