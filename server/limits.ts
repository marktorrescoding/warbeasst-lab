// How often somebody may do something. Kept in memory only, and forgotten when the time is up.
export class Limit {
  readonly #most: number;
  readonly #span: number;
  readonly #now: () => number;
  #since = -Infinity;
  #counts = new Map<string, number>();
  constructor(most: number, span: number, now = Date.now) { [this.#most, this.#span, this.#now] = [most, span, now]; }

  #isFree(who: string): boolean {
    if (this.#now() - this.#since >= this.#span) [this.#since, this.#counts] = [this.#now(), new Map<string, number>()];
    return (this.#counts.get(who) ?? 0) < this.#most;
  }
  forgive(who: string): void { this.#counts.delete(who); }
  // Whether it may, and counts it if so.
  take(who: string): boolean {
    if (!this.#isFree(who)) return false;
    this.#counts.set(who, (this.#counts.get(who) ?? 0) + 1);
    return true;
  }
}
