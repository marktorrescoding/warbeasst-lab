import type { Plan, Side } from '../rules/fight.ts';
import type { Game } from '../rules/game.ts';
import { fieldsOf } from '../ui/link.ts';
import type { Link } from '../ui/link.ts';
import type { Page, Showing, Versus } from '../ui/page.ts';
import type { Stage } from '../ui/borrow.ts';
import type { Widget } from '../ui/widgets.ts';
import { championFrom } from '../versus/champion.ts';
import type { Champion } from '../versus/champion.ts';
import type { Deed, Live, Match, Rival, Stable } from '../versus/wire.ts';
import { battlePage, challenge } from './battle.ts';
import { gameOf, lying, resultPage, versusOf } from './bout.ts';
import type { OnlineDeed } from './press.ts';

// The battle page and the fight between players, as this browser sees them. The server decides everything; this asks it what is new, all the time, and shows it.
type Duel = { match: Match; game: Game; until: number; isFocused: boolean }; // until: when the computer chooses, by this browser's clock
type Said = 'drop' | 'refuse' | 'accept' | 'computer';
type ArenaDeed = Exclude<OnlineDeed, { readonly do: 'submit' | 'cancel' | 'call' }>; // the others are for online.ts
const LIST = 5 * 12; // ticks between looking who is there
const AGAIN = 3 * 12; // and after no answer
const SILENT = 'the server does not answer. Try again';
const TOO_LATE = 'too late, look again';
const isLive = (value: unknown): value is Live => typeof value === 'object' && value !== null && 'version' in value && 'match' in value && 'asked' in value;
const listOf = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : []);
const HERE: readonly Rival['here'][] = ['here', 'away', 'fighting'];
const stableFrom = (value: unknown): Stable => {
  const { mine, rivals } = fieldsOf(value);
  return {
    mine: listOf(mine).map((each) => championFrom(each)).filter((each) => each !== null),
    rivals: listOf(rivals).flatMap((each): Rival[] => {
      const { name, here, animal: sent } = fieldsOf(each);
      const [animal, place] = [championFrom(sent), HERE.find((known) => known === here)];
      return typeof name === 'string' && animal !== null && place !== undefined ? [{ name, here: place, animal }] : [];
    }),
  };
};

const answers = (how: Said, { key, from, to }: Readonly<Record<'key' | 'from' | 'to', string>>): Deed => {
  switch (how) {
    case 'drop': return { do: how };
    case 'refuse': return { do: how, from };
    case 'accept': return { do: how, from, key };
    case 'computer': return { do: how, to, key };
  }
};

export class Arena {
  readonly #link: Link;
  readonly #stage: Stage;
  #name: string | null = null;
  #stop = new AbortController();
  #live: Live | null = null;
  #duel: Duel | null = null;
  #left = -1; // the fight that was left: news of it may still be on its way
  #stable: Stable | null = null;
  #key: string | null = null; // the animal picked
  #leaf = { mine: 0, rivals: 0 };
  #isListening = false;
  #wait = 0; // ticks until the next question
  #age = 0;
  #isSilent = false;
  isOpen = false;
  constructor(link: Link, stage: Stage) { [this.#link, this.#stage] = [link, stage]; }

  follow(name: string | null): void {
    if (name === this.#name) return;
    this.#stop.abort();
    this.#stop = new AbortController();
    if (this.#duel !== null) this.#close();
    Object.assign(this, { isOpen: false });
    [this.#name, this.#live, this.#stable, this.#key, this.#wait, this.#isListening] = [name, null, null, null, 0, false];
  }
  get game(): Game | null { return this.#duel?.game ?? null; }
  get isOn(): boolean { return this.isOpen || this.#duel !== null; }
  get mine(): Champion | null { return this.#stable?.mine.find(({ key }) => key === this.#key) ?? this.#stable?.mine[0] ?? null; }

  // ---------- what is new ----------
  tick(): void {
    const { hidden } = document;
    this.#wait -= 1;
    this.#age += 1;
    if (this.#name === null) return;
    if (!this.#isListening && this.#wait <= 0 && (!hidden || this.#duel !== null)) void this.#listen(this.#name, this.#stop.signal); // a page nobody looks at lets the server sleep
    if (this.isOpen && this.#duel === null && this.#age % LIST === 0) void this.look();
  }
  async #listen(name: string, stop: AbortSignal): Promise<void> {
    this.#isListening = true;
    const answer = await this.#link(`live?after=${this.#live?.version ?? -1}`, name, { stop }).catch(() => null);
    if (stop.aborted) return;
    this.#isListening = false;
    if (answer?.status === 200 && isLive(answer.body)) this.#take(answer.body);
    else this.#wait = AGAIN;
  }
  async look(): Promise<void> {
    const [name, { signal }] = [this.#name, this.#stop];
    if (name === null) return;
    const answer = await this.#link('stable', name).catch(() => null);
    if (signal.aborted) return;
    if (answer?.status === 200) this.#stable = stableFrom(answer.body);
    const wasSilent = this.#isSilent;
    this.#isSilent = answer?.status !== 200;
    if (this.#isSilent !== wasSilent) this.#stage.say(this.#isSilent ? SILENT : '');
  }
  // An answer to something else may be older than what is known.
  #hear(news: unknown): void { if (isLive(news) && news.version >= (this.#live?.version ?? 0)) this.#take(news); }
  #take(live: Live): void {
    this.#live = live;
    const { match } = live;
    if (match === null || match.id === this.#left) {
      if (this.#duel !== null && this.#duel.match.winner === null) this.#lose();
      return;
    }
    if (this.#duel?.match.id !== match.id) this.#begin(match);
    else if (match.round >= this.#duel.match.round) this.#go(this.#duel, match);
  }
  // The server started again and has forgotten the fight.
  #lose(): void {
    this.#close();
    this.isOpen = true;
    this.#stage.say('the server stopped, so this fight is over. Nobody won');
  }
  #begin(match: Match): void {
    this.isOpen = true; // that is where the way back leads
    this.#stage.enter();
    this.#duel = { match, game: gameOf(match), until: Date.now() + match.left * 1000, isFocused: false };
  }
  #go(duel: Duel, match: Match): void {
    const { game, isFocused } = duel;
    const isNew = match.round > duel.match.round;
    Object.assign(duel, { match, game: gameOf(match), until: Date.now() + match.left * 1000 });
    if (!isNew) return;
    duel.isFocused = false;
    this.#stage.play({ game, events: match.events, t: 0, focused: isFocused }, duel.game);
  }
  #close(): void {
    this.#duel = null;
    this.#stage.rest();
  }

  // ---------- what the player does ----------
  async #do(deed: Deed, name = this.#name ?? ''): Promise<boolean> {
    const { signal } = this.#stop;
    const answer = await this.#link('act', name, { body: deed }).catch(() => null);
    if (signal.aborted) return false;
    if (answer?.status !== 200) {
      this.#stage.say(answer?.status === 409 ? TOO_LATE : SILENT);
      return false;
    }
    this.#hear(answer.body);
    return true;
  }
  async plan(plan: Plan): Promise<void> {
    const duel = this.#duel;
    if (duel === null || duel.match.chosen.you || duel.match.winner !== null || this.#stage.isPlaying()) return;
    const { match } = duel;
    const choose = (you: boolean): void => { duel.match = { ...duel.match, chosen: { ...duel.match.chosen, you } }; };
    choose(true);
    duel.isFocused = plan.focus;
    const isDone = await this.#do({ do: 'plan', id: match.id, round: match.round, plan });
    if (!isDone && duel.match.round === match.round) choose(false);
  }
  press(what: ArenaDeed): void {
    if (what.do === 'battle') this.#open();
    else if (what.do === 'shut') this.isOpen = false;
    else this.#decide(what);
  }
  #decide(what: Exclude<ArenaDeed, { readonly do: 'battle' | 'shut' }>): void {
    switch (what.do) {
      case 'mine': { this.#key = what.key; break; }
      case 'leaf': { this.#leaf = { ...this.#leaf, [what.of]: what.page }; break; }
      case 'leave': { this.#leave(); break; }
      case 'rival': { this.#challenge(what.name); break; }
      case 'drop': case 'refuse': case 'accept': case 'computer': { this.#answer(what.do); }
    }
  }
  #open(): void {
    this.isOpen = true;
    void this.look();
  }
  // Whoever is there is asked. For anybody else the computer plays, at once.
  #challenge(rival: string): void {
    const isHere = this.#stable?.rivals.some(({ name, here }) => name === rival && here === 'here') === true;
    if (this.mine !== null) void this.#do({ do: isHere ? 'ask' : 'computer', to: rival, key: this.mine.key });
  }
  // What to say to whoever asks, or was asked. Nothing, if they are gone.
  #answer(how: Said): void {
    const [from = '', to = '', key = ''] = [this.#live?.asked?.from, this.#live?.asking?.to, this.mine?.key];
    const deed = answers(how, { key, from, to });
    if (Object.values(deed).every((each) => each !== '')) void this.#do(deed);
  }
  #leave(): void {
    if (this.#duel === null) return;
    this.#left = this.#duel.match.id;
    this.#close();
    this.#open();
    void this.#do({ do: 'leave' });
  }

  // ---------- what there is to see ----------
  get asked(): Widget[] { return this.#live?.asked && !this.isOn ? [challenge(this.#live.asked.from)] : []; }
  versus(): Versus | null {
    if (this.#duel === null) return null;
    return versusOf(this.#duel.match, Math.max(0, Math.ceil((this.#duel.until - Date.now()) / 1000)));
  }
  // The fight itself is painted like any other; only its end is a page of its own.
  ended(): Readonly<Record<Side, NonNullable<Showing['doing']>[Side]>> | null { return this.#duel === null || this.#duel.match.winner === null || this.#stage.isPlaying() ? null : lying(this.#duel.match); }
  result(page: Page): Page { return this.#duel === null ? page : resultPage(page, this.#duel.match); }
  page(showing: Showing): Page { return battlePage({ stable: this.#stable, mine: this.mine, live: this.#live, leaf: this.#leaf }, showing); }
}
