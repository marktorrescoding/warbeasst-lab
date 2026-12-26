import type { Link } from '../ui/link.ts';
import { cards, FIELD_BOX } from '../ui/page.ts';
import type { Page, Showing } from '../ui/page.ts';

// The page that asks for a password, after a name and before the game.
const LEAST = 4;
const [TICK, SLOW, AGAIN] = [12, 4 * 12, 5 * 12];
const SILENT = 'the server does not answer. Trying again';
const WAKING = 'the server is waking up. This can take a minute';
const PROBLEMS: Readonly<Record<number, string>> = {
  401: 'wrong password', 409: 'somebody has just taken this name. Go back and pick another', 429: 'too many tries. Wait ten minutes', 507: 'the server has no room for more players',
};
type State = { readonly name: string; known: boolean | null; words: string; isBusy: boolean; age: number };

export class Door {
  readonly #link: Link;
  readonly #enter: (name: string, isNew: boolean) => void;
  #state: State | null = null;
  constructor(link: Link, enter: (name: string, isNew: boolean) => void) { [this.#link, this.#enter] = [link, enter]; }

  get isOpen(): boolean { return this.#state !== null; }
  open(name: string): void {
    const state: State = { name, known: null, words: '', isBusy: false, age: 0 };
    this.#state = state;
    void this.#ask(state);
  }
  shut(): void { this.#state = null; }
  tick(): void {
    const state = this.#state;
    if (state === null) return;
    state.age += 1;
    if (state.known === null && !state.isBusy && state.age % AGAIN === 0) void this.#ask(state);
  }

  // Everything that is sent goes through here: what comes back when the page has moved on is dropped.
  async #send(state: State, path: string, body?: object): Promise<{ readonly status: number; readonly body: unknown } | null> {
    [state.isBusy, state.age] = [true, 0];
    const answer = await this.#link(path, state.name, body === undefined ? {} : { body }).catch(() => null);
    state.isBusy = false;
    if (this.#state !== state) return null;
    const { status } = answer ?? { status: 0 };
    state.words = status === 200 ? '' : PROBLEMS[status] ?? SILENT;
    return answer;
  }
  async #ask(state: State): Promise<void> {
    const answer = await this.#send(state, 'who');
    if (answer?.status === 200 && typeof answer.body === 'object' && answer.body !== null && 'known' in answer.body) state.known = answer.body.known === true;
  }
  async submit(password: string): Promise<void> {
    const state = this.#state;
    if (state === null || state.known === null || state.isBusy || password.length < LEAST) return;
    const { name, known } = state;
    const answer = await this.#send(state, 'enter', { name, password, isNew: !known });
    if (answer?.status === 404) state.known = false; // deleted a moment ago
    if (answer?.status !== 200) return;
    this.#state = null;
    this.#enter(name, !known);
  }

  #words({ name, known, words, isBusy, age }: State): string {
    if (isBusy && age > SLOW) return WAKING;
    if (words !== '') return words;
    if (known === null) return isBusy && age < TICK ? '' : 'one moment';
    return known ? `${name}, type your password` : `${name} is a new player. Choose a password with at least ${LEAST} letters or numbers. Pick one you use nowhere else`;
  }
  page({ tick, caption, typed = '' }: Showing): Page {
    const state = this.#state ?? { name: '', known: null, words: '', isBusy: false, age: 0 };
    const words = this.#words(state);
    const isReady = state.known !== null && !state.isBusy && typed.length >= LEAST;
    return {
      place: 'your password', step: 0, alt: words, scene: 'farm', zoom: 1, beasts: [],
      widgets: [
        ...cards([
          { icon: 'play', cover: 'play', title: 'play', press: isReady ? { kind: 'online', what: { do: 'submit' } } : null, hint: isReady ? '' : `at least ${LEAST} letters or numbers` },
          { icon: 'back', title: 'back', press: { kind: 'online', what: { do: 'cancel' } }, hint: 'choose another name' },
        ]),
        { kind: 'field', box: FIELD_BOX, words: '*'.repeat(typed.length), blink: tick % 12 < 7 },
        { kind: 'words', x: 292, y: 93, words },
        { kind: 'words', x: 292, y: 230, words: caption },
      ],
    };
  }
}
