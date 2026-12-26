import type { Game } from '../rules/game.ts';
import { fieldsOf } from '../ui/link.ts';
import type { Link } from '../ui/link.ts';
import type { Records } from '../ui/records.ts';
import { earnedIn, write } from '../ui/save.ts';
import type { Saved } from '../ui/save.ts';

// Animals that beat the game, on their way to the server. It plays their whole life back before it believes it, so what goes there is the life, from its first pick to its last.
// They wait in this browser until the server has them: a win is never lost because it was asleep.
type Waiting = { readonly key: string; readonly life: string | null; readonly name: string }; // life: null once the server has it, and only the name is new
type Store = { readonly recall: (key: string) => string | null; readonly remember: (key: string, value: string) => void };
type Now = { readonly game: Game; readonly records: Records };
const KEY = 'dogwolfshittyboy-won:';
const RETRY = 15 * 12; // ticks
const FINAL: ReadonlySet<number> = new Set([200, 400, 404, 422]); // asking again would change nothing

const waitingIn = (text: string | null): readonly Waiting[] => {
  try {
    const list: unknown = JSON.parse(text ?? '[]');
    return Array.isArray(list) ? list.flatMap((each: unknown): Waiting[] => {
      const { key, life, name } = fieldsOf(each);
      return typeof key === 'string' && typeof name === 'string' ? [{ key, name, life: typeof life === 'string' ? life : null }] : [];
    }) : [];
  } catch {
    return [];
  }
};

export class Winners {
  readonly #link: Link;
  readonly #store: Store;
  #start: { readonly life: Omit<Saved, 'picks'>; readonly from: number } | null = null;
  #due = 0;
  #isBusy = false;
  constructor(link: Link, store: Store) { [this.#link, this.#store] = [link, store]; }

  // ---------- the life that is going on ----------
  // Told of every step, also while a save is played back. picks: how many there are after it.
  sit({ seed, before }: Saved): void { this.#start = { life: { seed, before }, from: 0 }; }
  see({ game, records }: Now, picks: number): void {
    if (game.scene.at === 'lab') this.#start = { life: { seed: game.seed, before: earnedIn(game, records) }, from: picks };
  }
  keyOf(): string { return String(this.#start?.life.seed ?? 0); }
  #life(saved: Saved, { game, records }: Now): string | null {
    if (this.#start === null) return null;
    const { life, from } = this.#start;
    return write(from === 0 ? saved : { ...life, picks: saved.picks.slice(from) }, game, records);
  }

  // ---------- on their way ----------
  waiting(player: string): readonly Waiting[] { return waitingIn(this.#store.recall(KEY + player)); }
  #write(player: string, list: readonly Waiting[]): void { this.#store.remember(KEY + player, list.length === 0 ? '' : JSON.stringify(list)); }
  won(player: string, saved: Saved, now: Now): void {
    const [key, life, list] = [this.keyOf(), this.#life(saved, now), this.waiting(player)];
    if (life === null || list.some((each) => each.key === key)) return;
    this.#write(player, [...list, { key, life, name: '' }]);
    this.#due = 0;
  }
  call(player: string, key: string, name: string): void {
    const list = this.waiting(player);
    const known = list.find((each) => each.key === key) ?? { key, life: null, name };
    this.#write(player, [...list.filter((each) => each.key !== key), { ...known, name }]);
    this.#due = 0;
  }
  move(from: string, to: string): void {
    this.#write(to, this.waiting(from));
    this.#write(from, []);
  }

  // Once every step of the page. Says whether the server took something.
  async tick(player: string): Promise<boolean> {
    this.#due -= 1;
    const [next] = this.waiting(player);
    if (next === undefined || this.#isBusy || this.#due > 0) return false;
    this.#isBusy = true;
    try { return await this.#send(player, next); } catch { return false; } finally {
      this.#isBusy = false;
      if (this.#due <= 0) this.#due = RETRY;
    }
  }
  async #send(player: string, { key, life, name }: Waiting): Promise<boolean> {
    const { status } = life === null ? await this.#link('call', player, { body: { key, name } }) : await this.#link('won', player, { body: { life, name } });
    if (!FINAL.has(status)) return false;
    // It may have been given a name meanwhile, and one that had arrived before keeps its old one until it is told.
    this.#write(player, this.waiting(player).flatMap((each): Waiting[] => {
      if (each.key !== key) return [each];
      const isNamed = life === null ? each.name === name : each.name === '';
      return status === 200 && !isNamed ? [{ ...each, life: null }] : [];
    }));
    this.#due = 1;
    return status === 200;
  }
}
