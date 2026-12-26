import { join } from './join.ts';
import { fieldsOf } from './link.ts';
import type { Link } from './link.ts';
import { isOutdated } from './save.ts';

// Keeps a copy of a player's save on a server, so that the same name finds the same game on another computer.
// The save in this browser always comes first: the game never waits for the server, and without one it goes on as before.
type Kept = { readonly save: string; readonly built: number; readonly revision: number }; // built: when the page was built that made it
export type Held = Kept & { readonly marks: readonly string[] }; // marks: of the last saves that came in
export type Sent = Kept & { readonly mark: string }; // revision: the one it takes the place of
export type Server = {
  readonly get: (name: string) => Promise<Held | null>; // null: nobody by that name
  readonly put: (name: string, sent: Sent) => Promise<{ readonly revision: number } | { readonly instead: Held }>; // instead: somebody else was first
};
// The page as this sees it. `show` stores a save and plays on from there.
export type Desk = {
  readonly text: (name: string) => string;
  readonly show: (name: string, save: string, said: string) => void;
  readonly isResting: () => boolean; // on the start page, with nothing going on
  readonly recall: (key: string) => string | null;
  readonly remember: (key: string, value: string) => void;
};

export const TICKS = 12; // in a second
export const WAITS = { save: 3, retry: [5, 10, 20, 40, 60], looking: 120 } as const; // seconds
export const LOOKING = 'looking for your saved game';
export const ENDED = 'two games joined, one run ended';
const KEY = 'dogwolfshittyboy-server:'; // and the name: what this browser and the server last agreed on
const SENT = 'dogwolfshittyboy-sent:'; // what was sent and never answered. A page that closes hears no answer.
type Agreed = { readonly revision: number; readonly save: string | null };
const NEVER: Agreed = { revision: 0, save: null };

export class Cloud {
  readonly #server: Server;
  readonly #desk: Desk;
  readonly #built: number;
  #name: string | null = null;
  #begun = ''; // the save as it was when the player sat down
  #seen: unknown = null;
  #due = Infinity; // ticks until the next exchange
  #age = 0;
  #fails = 0;
  #isBusy = false;
  #hasMet = false; // the server has answered for this player
  #isHeld = false; // the server has something else, and somebody is playing
  #isOld = false; // the server knows rules newer than this page: hands off

  constructor(server: Server, desk: Desk, built: number) {
    this.#server = server;
    this.#desk = desk;
    this.#built = built;
  }

  // For the start page, until the server has answered. A sleeping one takes a minute.
  get notice(): string { return this.#name !== null && !this.#hasMet && this.#age > TICKS && this.#age < WAITS.looking * TICKS ? LOOKING : ''; }

  follow(name: string | null): void {
    if (name === null && this.#name !== null) for (const key of [KEY, SENT]) this.#desk.remember(key + this.#name, ''); // forgotten here, not on the server
    this.#name = name;
    this.#begun = name === null ? '' : this.#desk.text(name);
    [this.#seen, this.#due, this.#age, this.#fails] = [null, name === null ? Infinity : 0, 0, 0];
    [this.#hasMet, this.#isHeld, this.#isOld] = [false, false, false];
  }

  // Once every step of the page. `saved` is whatever changes when the save does.
  tick(saved: unknown): Promise<void> | null {
    if (this.#name === null || this.#isOld) return null;
    this.#age += 1;
    if (this.#seen !== saved) {
      if (this.#seen !== null) this.#due = Math.min(this.#due, WAITS.save * TICKS);
      this.#seen = saved;
    }
    if (this.#isHeld) this.#due = this.#isFree(this.#name) ? 0 : Infinity;
    this.#due -= 1;
    return this.#due < 0 && !this.#isBusy ? this.#exchange(this.#name) : null;
  }

  // The page is closing: send what is waiting.
  hurry(): void { if (this.#name !== null && this.#hasMet && !this.#isHeld && !this.#isBusy && !this.#isOld) void this.#exchange(this.#name); }

  #isFree(name: string): boolean { return this.#desk.isResting() || this.#desk.text(name) === this.#begun; }

  #agreed(name: string): Agreed {
    const [revision, ...save] = (this.#desk.recall(KEY + name) ?? '').split(':');
    return save.length === 0 ? NEVER : { revision: Number(revision), save: save.join(':') };
  }
  // The save that was sent without an answer, if it did arrive: then that is what both had last.
  #sentTo(name: string, { marks }: Held): string | null {
    const [mark = '', ...save] = (this.#desk.recall(SENT + name) ?? '').split(':');
    return marks.includes(mark) ? save.join(':') : null;
  }
  #agree(name: string, { revision, save }: Pick<Held, 'revision' | 'save'>): void {
    this.#desk.remember(KEY + name, `${revision}:${save}`);
    this.#desk.remember(SENT + name, '');
  }

  async #exchange(name: string): Promise<void> {
    [this.#isBusy, this.#due] = [true, Infinity];
    try {
      await (this.#hasMet && !this.#isHeld ? this.#send(name, 3) : this.#meet(name, await this.#server.get(name), 3));
      if (this.#name === name) [this.#hasMet, this.#fails] = [true, 0];
    } catch {
      if (this.#name === name) {
        this.#due = (WAITS.retry[Math.min(this.#fails, WAITS.retry.length - 1)] ?? 0) * TICKS;
        this.#fails += 1;
      }
    } finally {
      this.#isBusy = false;
      if (this.#name !== name && this.#name !== null) this.#due = 0; // somebody else sat down meanwhile
    }
  }

  async #send(name: string, tries: number): Promise<void> {
    const { revision, save: last } = this.#agreed(name);
    const save = this.#desk.text(name);
    if (save === '' || save === last) return;
    if (tries === 0) throw new Error('somebody else is always first');
    const mark = Math.random().toString(36).slice(2, 12);
    this.#desk.remember(SENT + name, `${mark}:${save}`);
    const answer = await this.#server.put(name, { save, revision, mark, built: this.#built });
    if ('instead' in answer) await this.#meet(name, answer.instead, tries - 1);
    else if (this.#name === name) this.#agree(name, { revision: answer.revision, save }); // or they left meanwhile, and may have been forgotten
  }

  // What the server has against what is here. Whatever comes of it is stored here before anything is sent, so that an answer that gets lost does no harm.
  async #meet(name: string, theirs: Held | null, tries: number): Promise<void> {
    if (this.#name !== name) return;
    if (theirs !== null) {
      this.#isOld = theirs.built > this.#built && isOutdated(theirs.save);
      if (this.#isOld) return;
      const mine = this.#desk.text(name);
      const { save, ended } = join(mine, theirs.save, this.#sentTo(name, theirs) ?? this.#agreed(name).save);
      this.#isHeld = save !== mine && !this.#isFree(name);
      if (this.#isHeld) return;
      if (save !== mine) {
        this.#desk.show(name, save, ended ? ENDED : '');
        this.#begun = this.#desk.text(name);
        this.#seen = null;
      }
      this.#agree(name, theirs);
    }
    await this.#send(name, tries);
  }
}

const isHeld = (value: unknown): value is Held =>
  typeof value === 'object' && value !== null && 'save' in value && typeof value.save === 'string' && 'revision' in value && typeof value.revision === 'number' && 'built' in value && typeof value.built === 'number' && 'marks' in value && Array.isArray(value.marks);
const heldIn = (value: unknown): Held => { if (!isHeld(value)) throw new Error('not an answer'); return value; };
export const serverAt = (link: Link): Server => ({
  get: async (name) => {
    const { status, body } = await link('save', name);
    if (status === 404) return null;
    if (status !== 200) throw new Error(String(status));
    return heldIn(body);
  },
  put: async (name, kept) => {
    const { status, body } = await link('save', name, { body: kept });
    if (status === 409) return { instead: heldIn(body) };
    if (status !== 200) throw new Error(String(status));
    const { revision } = heldIn({ ...kept, marks: [], ...fieldsOf(body) });
    return { revision };
  },
});
