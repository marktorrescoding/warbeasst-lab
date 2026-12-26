import type { IncomingMessage } from 'node:http';
import { cookieWith, hashOf, lock, newToken, noCookie, opens, tokenIn } from './gate.ts';
import { addressOf, isSafe, NOTHING, OFTEN, say, WRONG } from './http.ts';
import type { Answer, Asked } from './http.ts';
import { Limit } from './limits.ts';
import { entryFrom } from './said.ts';
import type { Entry } from './said.ts';
import { NAMES } from './store.ts';
import type { Store } from './store.ts';

// Who may come in: a name and its password, and afterwards the cookie.
const MINUTE = 60_000;
export const TRIES = { wrong: 10, entries: 60, names: 30 } as const; // wrong: passwords for one name in ten minutes, entries: from one address in ten minutes, names: new ones from one address in a day. (P)

export class Door {
  readonly #store: Store;
  readonly #wrong: Limit;
  readonly #entries: Limit;
  readonly #names: Limit;
  readonly #good = new Map<string, string>(); // sign-ins that were good before, so that the database is not asked every second
  constructor(store: Store, now: () => number) {
    this.#store = store;
    [this.#wrong, this.#entries, this.#names] = [new Limit(TRIES.wrong, 10 * MINUTE, now), new Limit(TRIES.entries, 10 * MINUTE, now), new Limit(TRIES.names, 24 * 60 * MINUTE, now)];
  }

  async who(name: string, request: IncomingMessage): Promise<Answer> {
    return this.#entries.take(addressOf(request)) ? say(200, { known: await this.#store.lockOf(name) !== null }) : OFTEN;
  }
  async enter({ request, said }: Asked): Promise<Answer> {
    const entry = entryFrom(said);
    if (entry === null) return WRONG;
    if (!this.#entries.take(addressOf(request))) return OFTEN;
    const kept = await this.#store.lockOf(entry.name);
    if (entry.isNew) return kept === null ? this.#enroll(entry, request) : say(409, { error: 'taken' }); // somebody else took it a moment ago
    return kept === null ? NOTHING : this.#open(entry, kept, request);
  }
  async #enroll({ name, password }: Entry, request: IncomingMessage): Promise<Answer> {
    if (!this.#names.take(addressOf(request))) return OFTEN;
    const outcome = await this.#store.enroll(name, await lock(password));
    if (outcome === 'full') return say(507, { error: `there is only room for ${NAMES} players` });
    return outcome === 'done' ? this.welcome(name, request) : say(409, { error: 'taken' });
  }
  async #open({ name, password }: Entry, kept: string, request: IncomingMessage): Promise<Answer> {
    if (!this.#wrong.take(name)) return OFTEN; // counted before it is looked at, so that many at once are no way around it
    if (!await opens(password, kept)) return say(401, { error: 'wrong password' });
    this.#wrong.forgive(name);
    return this.welcome(name, request);
  }
  async welcome(name: string, request: IncomingMessage): Promise<Answer> {
    const token = newToken();
    await this.#store.signIn(name, hashOf(token));
    return { status: 200, body: { name }, cookie: cookieWith(name, token, isSafe(request)) };
  }

  async knows(name: string, { headers: { cookie } }: IncomingMessage): Promise<boolean> {
    const token = tokenIn(cookie, name);
    if (token === null) return false;
    const hash = hashOf(token);
    if (this.#good.get(hash) === name) return true;
    if (await this.#store.whose(hash) !== name) return false;
    if (this.#good.size > NAMES) this.#good.clear();
    this.#good.set(hash, name);
    return true;
  }
  // That name is nobody now, or somebody else.
  close(name: string): void { for (const [hash, who] of this.#good) if (who === name) this.#good.delete(hash); }
  async forget(name: string, request: IncomingMessage): Promise<Answer> {
    await this.#store.forget(name);
    this.close(name);
    return { status: 200, body: {}, cookie: noCookie(name, isSafe(request)) };
  }
}
