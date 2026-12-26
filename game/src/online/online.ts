import type { Plan } from '../rules/fight.ts';
import type { Game } from '../rules/game.ts';
import { Cloud, serverAt } from '../ui/cloud.ts';
import { linkTo } from '../ui/link.ts';
import type { Link } from '../ui/link.ts';
import { pageFor } from '../ui/pages.ts';
import type { CardText, Choice, Page, Showing } from '../ui/page.ts';
import { tidy } from '../ui/players.ts';
import type { Playback } from '../ui/playback.ts';
import type { Records } from '../ui/records.ts';
import type { Saved } from '../ui/save.ts';
import { replace, saveOf } from '../ui/seats.ts';
import { recall, remember } from '../ui/store.ts';
import type { Widget } from '../ui/widgets.ts';
import { championIn } from '../versus/champion.ts';
import type { Champion } from '../versus/champion.ts';
import type { Stage } from '../ui/borrow.ts';
import { Arena } from './arena.ts';
import { callingPage } from './battle.ts';
import { Door } from './door.ts';
import type { OnlineDeed } from './press.ts';
import { Winners } from './winners.ts';

// Everything a page with a server has on top of the game: passwords, saves that follow the player, animals that won, and fights between players.
type App = { readonly name: string | null; readonly asking: boolean; readonly game: Game; readonly records: Records; readonly saved: Saved };
export type Front = Stage & {
  readonly app: App;
  readonly isIdle: () => boolean;
  readonly sitDown: (name: string, isKnown?: boolean) => void;
  readonly type: (words: string) => void; readonly typed: () => string;
  readonly moved: (from: string, to: string) => void; readonly gone: () => void; // a player has a new name, or is no more
};
const SIGNED = 'dogwolfshittyboy-signed:'; // and the name: this browser has been let in. The sign-in itself is where no page can read it
const NOT_NOW = 'the server does not answer. Nothing has changed';

export class Online {
  readonly #front: Front;
  readonly #link: Link;
  readonly #cloud: Cloud;
  readonly #door: Door;
  readonly #winners: Winners;
  readonly #arena: Arena;
  #calling: Champion | null = null; // the animal that is getting a name
  #stranger: string | null = null; // who has to say the password again, when there is time
  constructor(address: string, built: number, front: Front) {
    this.#front = front;
    this.#link = linkTo(address, (name) => { this.#stranger = name; });
    this.#cloud = new Cloud(serverAt(this.#link), {
      text: saveOf, isResting: front.isIdle, recall, remember,
      show: (name, save, said) => { replace(name, save); front.sitDown(name); front.say(said); },
    }, built);
    this.#door = new Door(this.#link, (name, isNew) => { this.#enter(name, isNew); });
    this.#winners = new Winners(this.#link, { recall, remember });
    this.#arena = new Arena(this.#link, front);
    addEventListener('pagehide', () => { this.#cloud.hurry(); });
  }

  // ---------- who plays ----------
  // Whoever has been let in here before sits down at once, as without a server.
  arrive(name: string): void {
    if (name === '') return;
    if (recall(SIGNED + name) === 'yes') this.#sit(name, false);
    else this.#knock(name);
  }
  #knock(name: string): void {
    this.#front.type('');
    this.#door.open(name);
  }
  #enter(name: string, isNew: boolean): void {
    remember(SIGNED + name, 'yes');
    this.#sit(name, !isNew);
  }
  #sit(name: string, isKnown: boolean): void {
    this.#front.sitDown(name, isKnown);
    this.#follow(name);
  }
  #follow(name: string | null): void {
    this.#calling = null;
    this.#cloud.follow(name);
    this.#arena.follow(name);
  }
  async rename(from: string, to: string): Promise<void> {
    const answer = await this.#link('rename', from, { body: { to } }).catch(() => null);
    if (answer?.status !== 200) {
      this.#front.say(answer?.status === 409 ? `${to} already plays here, or you are in a fight` : NOT_NOW);
      return;
    }
    remember(SIGNED + from, '');
    remember(SIGNED + to, 'yes');
    this.#winners.move(from, to);
    this.#front.moved(from, to);
    this.#follow(null); // the old name is nobody here now
    this.#follow(to);
  }
  async forget(name: string): Promise<void> {
    const answer = await this.#link('forget', name, { body: {} }).catch(() => null);
    if (answer?.status !== 200) {
      this.#front.say(NOT_NOW);
      return;
    }
    remember(SIGNED + name, '');
    this.#follow(null);
    this.#front.gone();
  }

  // ---------- the game goes on ----------
  // What to tell while a save is played back.
  reader(saved: Saved): (action: unknown, now: { readonly game: Game; readonly records: Records }) => void {
    let picks = 0;
    this.#winners.sit(saved);
    return (_, now) => { picks += 1; this.#winners.see(now, picks); };
  }
  played(): void {
    const { app } = this.#front;
    this.#winners.see(app, app.saved.picks.length);
  }
  tick(): void {
    const { app, isIdle } = this.#front;
    this.#door.tick();
    this.#arena.tick();
    void this.#cloud.tick(app.saved);
    if (app.name === null || app.asking) return;
    if (this.#stranger === app.name && isIdle() && !this.#door.isOpen) this.#ask(app.name);
    if (app.game.scene.at === 'won' && this.#told !== app.game) {
      this.#told = app.game;
      this.#winners.won(app.name, app.saved, app);
    }
    void this.#winners.tick(app.name).then((isNew) => { if (isNew) void this.#arena.look(); });
  }
  #told: Game | null = null;
  // The sign-in is over: the password once more, and then on with the game.
  #ask(name: string): void {
    this.#stranger = null;
    remember(SIGNED + name, '');
    this.#knock(name);
  }

  // ---------- what there is to press ----------
  press(what: OnlineDeed): void {
    if (what.do === 'submit') this.#submit();
    else if (what.do === 'cancel') this.#cancel();
    else if (what.do === 'call') this.#call();
    else this.#arena.press(what);
  }
  #submit(): void {
    const { typed, type, app } = this.#front;
    if (this.#door.isOpen) {
      void this.#door.submit(typed());
      return;
    }
    const name = tidy(typed());
    if (this.#calling === null || name === '' || app.name === null) return;
    this.#winners.call(app.name, this.#calling.key, name);
    this.#calling = null;
    type('');
  }
  #cancel(): void {
    this.#front.type('');
    if (this.#door.isOpen && !this.#front.app.asking) this.#front.gone(); // there is no playing on as somebody the server does not know
    this.#door.shut();
    this.#calling = null;
  }
  #call(): void {
    const { app, type } = this.#front;
    this.#calling = this.#arena.isOpen ? this.#arena.mine : championIn(app.game, this.#winners.keyOf());
    if (this.#calling !== null) type(this.#nameOf(this.#calling));
  }
  #nameOf({ key, name }: Champion): string { return this.#winners.waiting(this.#front.app.name ?? '').find((each) => each.key === key && each.name !== '')?.name ?? name; }
  plan(plan: Plan): void { void this.#arena.plan(plan); }

  // ---------- what there is to see ----------
  get notice(): string { return this.#cloud.notice; }
  get typing(): 'nothing' | 'words' | 'password' {
    if (this.#door.isOpen) return 'password';
    return this.#calling === null ? 'nothing' : 'words';
  }
  get game(): Game | null { return this.#arena.game; } // of the fight between players that is on
  get isOn(): boolean { return this.#door.isOpen || this.#calling !== null || this.#arena.isOn; }
  get over(): Widget[] { return this.#front.app.asking || this.isOn ? [] : this.#arena.asked; }
  // One more card on the start page, and one on the last page of a win.
  get also(): readonly CardText[] {
    const { scene } = this.#front.app.game;
    if (scene.at === 'lab') return [{ icon: 'bite', cover: 'play', title: 'battle', press: { kind: 'online', what: { do: 'battle' } }, hint: 'fight the animals of other players' }];
    return scene.at === 'won' ? [{ icon: 'pencil', cover: 'rename', title: 'name it', press: { kind: 'online', what: { do: 'call' } }, hint: 'it can now fight the animals of other players' }] : [];
  }
  // playback: a round that is being shown, and `showing` is how it looks by now.
  page(choice: Choice, showing: Showing, playback: Playback | null): Page | null {
    if (this.#door.isOpen) return this.#door.page(showing);
    if (this.#calling !== null) return callingPage(this.#calling, showing);
    const [{ game }, versus] = [this.#arena, this.#arena.versus()];
    const shown = playback?.game ?? game;
    if (shown === null || versus === null) return this.#arena.isOpen ? this.#arena.page(showing) : null;
    const doing = this.#arena.ended();
    return doing === null ? pageFor(shown, choice, { ...showing, versus }) : this.#arena.result(pageFor(shown, choice, { ...showing, versus, doing }));
  }
}
