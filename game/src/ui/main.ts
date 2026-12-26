import type { Action, Game } from '../rules/game.ts';
import type { App } from './app.ts';
import { stageFor } from './borrow.ts';
import { STAGE } from './brush.ts';
import { Buttons, place } from './buttons.ts';
import { endingOf, endingPage, isShowing, paintEnding, resumed, skipped } from './ending.ts';
import { recordPage } from './record.ts';
import { paintLetters } from './effects.ts';
import { canvas, form, input, stage, turn, world } from './elements.ts';
import { corners, dnaOn, paintHeader } from './header.ts';
import { showCredits } from './credits.ts';
import { flip, recallQuiet } from './hush.ts';
import { brewed, lastMade } from './lab.ts';
import { lean } from './lean.ts';
import { paintNews, showOff } from './levelup.ts';
import { mealAfter } from './meal.ts';
import { paintInside } from './inside.ts';
import { fearAfter } from './moods.ts';
import { hurry, newsOf, SILENT } from './news.ts';
import { afresh, aimAfter, FIELD_BOX, UNDECIDED } from './page.ts';
import type { Page, Showing } from './page.ts';
import { mealPage, pageFor, SHOWN, whoPage } from './pages.ts';
import { aloud, Pen } from './pen.ts';
import { tidy } from './players.ts';
import { hear } from './heard.ts';
import { advance, playbackOf, show, type Playback } from './playback.ts';
import { homeOf } from './home.ts';
import { tally } from './records.ts';
import { onward, placeOf, poolAfter, relive, restart, savedAfter, type Saved } from './save.ts';
import { onlineFor } from './keeper.ts';
import { seatedIn } from './seating.ts';
import { fresh, names, reseat, seat, seatsOf, store, unseat } from './seats.ts';
import { appearing } from './stack.ts';
import { stepsFor } from './steps.ts';
import { paintTurn } from './touch.ts';
import { dotsFor, jolt, spareIn } from './camera.ts';
import { inOneFrame, Window } from './view.ts';
import { isLean, isSeat, paint } from './widgets.ts';
import type { Deed, Press, Seated, SeatDeed, Widget } from './widgets.ts';
import { Speaker } from '../sound/speaker.ts';
import { tuneOn } from './tunes.ts';
import type { VoiceName } from '../sound/voices.ts';

const pen = new Pen(canvas, STAGE.w, STAGE.h);
const view = new Window(world);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const speaker = new Speaker(recallQuiet(), import.meta.env.BASE_URL);
const say = (...voices: readonly VoiceName[]): void => { speaker.play(voices.map((voice) => ({ voice, pitch: 1 }))); };

const start = fresh();
const app: App = { name: null, asking: true, typed: '', ...relive(start), saved: start, choice: UNDECIDED, playback: null, meal: null, ending: null, news: SILENT, effects: [], shake: 0, hint: '', over: null, tick: 0, brew: 0, dots: 1, scale: 1, spare: { x: 0, y: 0 } };

const type = (words: string): void => { app.typed = input.value = words; };
// Whatever was going on makes room for this game.
const open = (saved: Saved, name: string | null): void => {
  Object.assign(app, { name, saved, ...relive(saved, online.reader(saved)), asking: name === null, playback: null, meal: null, ending: null, news: SILENT, effects: [], shake: 0, hint: '' });
  app.ending = resumed(app.game, homeOf(app.game, app.choice));
};
const sitDown = (name: string, isKnown = false): void => { // isKnown: the server has met them
  if (name === '') return;
  const { saved, outdated, isNew } = seat(name);
  open(saved, name);
  if (outdated) app.hint = 'new rules, new run';
  type('');
  app.choice = afresh({ ...UNDECIDED, ...lastMade(app.game), desk: isNew && !isKnown ? 'howto' : 'shut' }, app.game.scene);
  store(name, app);
};
const isIdle = (): boolean => app.game.scene.at === 'lab' && app.playback === null && app.ending === null && app.meal === null && !online.isOn;
const gone = (): void => {
  unseat(app.name ?? '');
  open(fresh(), null);
  app.choice = UNDECIDED;
};
const moved = (from: string, to: string): void => {
  reseat(from, to);
  Object.assign(app, { name: to, choice: { ...app.choice, desk: 'open' } });
};
// What only a page with a server has (keeper.ts). A fight between players borrows the stage, and the game waits as it was.
const online = onlineFor({ app, isIdle, sitDown, moved, gone, type, typed: () => app.typed, ...stageFor(app) });
const onStage = (): Game => online.game ?? app.game;

// One real step of the game: play it, save it, and say so if it earned something.
const play = (action: Action): void => {
  const { game: before, choice } = app;
  const index = placeOf(before, action);
  app.game = onward(before, action, app.saved.gift, app.records);
  Object.assign(app, { records: tally(app.records, before, app.game), pool: poolAfter(app.pool, app.game) });
  app.saved = savedAfter(app.saved, index, app.game, app.records);
  online.played();
  app.choice = afresh({ ...choice, aim: aimAfter(before.scene, app.game.scene, choice.aim), focus: false, compare: false }, app.game.scene);
  app.playback = playbackOf(before, app.game, action, choice);
  app.effects = []; // whatever the last turn still had to say
  app.meal = mealAfter(before, app.game, action, app.dots);
  if (action.do === 'mutate') say('mutate');
  if (app.name !== null) store(app.name, app);
  app.ending = endingOf(before, app.game, calm.matches);
  app.news = hurry(app.news, newsOf(before, app.game));
};

// Starting over keeps every animal you beat and everything you earned.
const startOver = (): void => {
  open(restart(app.game, fresh().seed, app.records), app.name);
  app.choice = afresh({ ...app.choice, desk: 'shut', bragging: 0 }, app.game.scene);
  if (app.name !== null) store(app.name, app);
};

const arrive = (name: string): void => { online.arrive(name); };
const takeName = (from: string | null, to: string): void => {
  if (from === null || to === '' || names().includes(to)) return;
  void online.rename(from, to);
};
// Who plays, and starting over.
const manage = (what: SeatDeed): void => {
  switch (what.kind) {
    case 'who': { app.asking = !app.asking; type(''); break; }
    case 'restart': { startOver(); break; }
    case 'enter': { arrive(app.typed); break; }
    case 'player': { arrive(what.name); break; }
    case 'forget': { void online.forget(app.name ?? ''); break; }
    case 'rename': { takeName(app.name, app.typed); }
  }
};

const act = (action: Action): void => {
  if (online.game === null) play(action);
  else if (action.do === 'turn') online.plan(action.plan);
};
const happen = (what: Exclude<Deed, SeatDeed>): void => {
  switch (what.kind) {
    case 'act': { act(what.action); break; }
    case 'online': { online.press(what.what); break; }
    case 'skip': { Object.assign(app, { meal: null, effects: [], ending: skipped(app.ending) }); break; }
    case 'credits': { void showCredits(); break; }
    case 'sound': case 'music': { flip(speaker, what.kind); }
  }
};

const press = (what: Press): void => {
  Object.assign(app, { hint: '', over: null });
  if (isLean(what)) app.choice = lean(what, app.choice);
  else if (isSeat(what)) manage(what);
  else happen(what);
  if (what.kind === 'unite') { app.brew = brewed({ ...app, brew: 0 }, calm.matches); say('mutate'); } // at once, so that a still picture never goes blank
  if (what.kind === 'desk' && what.to === 'rename') type(app.name ?? '');
  render();
};

const buttons = new Buttons(stage, { press, over: (button) => { Object.assign(app, { hint: button?.hint ?? '', over: button?.press ?? null }); }, stir: inOneFrame(() => { render(); }) }); // a button answers the pointer at once, not at the next step

// Settings, the record, or somebody else's turn: the game waits.
const away = (): boolean => app.asking || app.choice.desk !== 'shut' || (online.isOn && online.game === null);
const isTyping = (): boolean => (online.isOn ? online.typing !== 'nothing' : app.asking || app.choice.desk === 'rename');

// Everybody's animal while you choose who plays, and yours in the settings.
const faces = (): Readonly<Record<string, Seated>> => (app.asking ? seatsOf(SHOWN) : { [app.name ?? '']: seatedIn(app.game, app.records) });
const stillLife = ({ tick, dots, game, choice, playback } = app): Showing => ({ tick, dots, calm: calm.matches, doing: null, flash: null, caption: app.hint, notice: online.notice, also: online.also, stars: app.records.stars, over: app.over, brew: app.brew, home: homeOf(game, choice), player: app.name ?? '', quiet: speaker.quiet, typed: app.typed, names: names(), seats: faces(), ...(playback === null ? {} : show(playback, tick)) });
const look = (): Page => {
  const { playback, meal, ending, news, choice, game } = app;
  const still = stillLife();
  const theirs = online.page(choice, still, playback);
  if (theirs !== null) return theirs;
  if (app.asking) return whoPage({ ...app, names: names() }, still);
  if (choice.desk === 'record') return recordPage(app.records, still);
  if (away()) return pageFor(game, choice, still);
  if (playback !== null) return pageFor(playback.game, choice, still);
  if (ending !== null) return endingPage(ending, still);
  if (meal !== null) return { ...mealPage(meal.scene, meal.zoom), alt: meal.alt };
  return pageFor(game, choice, game.scene.at === 'spoils' ? { ...still, doing: { you: showOff(news), foe: { kind: 'waiting' } } } : still);
};

const isEnding = (): boolean => isShowing(app.ending) && app.playback === null && !away() && !online.isOn;
const paintOver = (zoom: number): void => {
  if (away()) return;
  for (const effect of app.effects) paintLetters(pen, effect, zoom);
  if (app.playback !== null || online.isOn) return;
  if (app.ending !== null) paintEnding(pen, app.ending, calm.matches);
  if (!isEnding() && app.meal === null) paintNews(pen, app.news, { x: 424, y: 82 });
};

const quakesIn = ({ beasts }: Page): boolean => !calm.matches && beasts.some(({ stage: { quake } }) => quake >= 0.5);
const listen = (): void => { // for what is being typed
  if (form.hidden !== isTyping()) return;
  form.hidden = !isTyping();
  input.type = online.typing === 'password' ? 'password' : 'text';
  if (isTyping()) input.focus();
};
const cornersNow = (dna: number | null): readonly Widget[] => (isEnding() || app.choice.desk.endsWith('howto') ? [] : corners(app.asking || online.isOn ? null : away(), speaker.quiet, app.spare.y, dna));
const render = (): void => {
  const [page, dna] = [look(), online.isOn ? null : dnaOn(app)];
  view.paint({ place: page.scene, zoom: page.zoom, tick: app.tick, jolt: jolt(app.shake, quakesIn(page), app.tick), calm: calm.matches || isEnding(), spare: app.spare }, (inside) => { paintInside(inside, page, { ...app, ending: online.isOn ? null : app.ending, calm: calm.matches, away: away() }); });
  pen.clear();
  paintHeader(pen, { place: page.place, step: page.step, dna, quiet: speaker.quiet, settings: !app.asking && !online.isOn });
  const widgets = [...page.widgets, ...online.over];
  for (const widget of widgets) paint(pen, widget, buttons.touch(widget));
  paintOver(page.zoom);
  canvas.setAttribute('aria-label', aloud(page.alt));
  buttons.show([...widgets, ...cornersNow(dna)].filter((widget) => 'press' in widget), app.scale);
  listen();
};

const stepFight = (playing: Playback): void => {
  const { playback, landed, shake } = advance(playing);
  const { scene } = playing.game;
  app.playback = playback;
  app.effects = appearing(app.effects, { playing, playback, landed, game: onStage(), dots: app.dots });
  if (landed !== null) {
    if (scene.at === 'fight') hear(speaker, landed, scene.fight);
    if (!calm.matches) app.shake = Math.max(app.shake, shake);
  }
  if (playback === null && fearAfter(onStage()).length > 0) say('fear');
};
const steps = stepsFor(app, { speaker, say, isCalm: () => calm.matches });
const stepShow = (): void => {
  if (app.playback !== null) stepFight(app.playback);
  else if (online.isOn) return;
  else if (app.ending !== null) steps.ending();
  else if (app.meal !== null) steps.meal(app.meal);
  else steps.news();
};

const step = (): void => {
  Object.assign(app, { tick: app.tick + 1, brew: brewed(app, calm.matches) });
  if (!away()) {
    app.shake = Math.max(0, app.shake - 1);
    app.effects = app.effects.map((effect) => ({ ...effect, life: effect.life - 1 })).filter((effect) => effect.life > 0);
    stepShow();
  }
  online.tick();
  const { scene, mixing } = app.playback?.game ?? onStage();
  speaker.music(tuneOn({ scene, meal: app.meal, home: homeOf({ scene, mixing }, app.choice), ending: online.isOn ? null : app.ending, asking: app.asking }));
  render();
};

const resize = (): void => {
  const [w, h] = [innerWidth * devicePixelRatio, innerHeight * devicePixelRatio];
  app.dots = dotsFor(w, h);
  app.spare = spareIn(w, h, app.dots);
  app.scale = app.dots / devicePixelRatio;
  stage.style.width = `${STAGE.w * app.scale}px`;
  stage.style.height = `${STAGE.h * app.scale}px`;
  pen.cover(app.dots, app.spare);
};

paintTurn(turn);
place(input, FIELD_BOX);
input.addEventListener('input', () => { app.typed = online.typing === 'password' ? input.value : tidy(input.value); });
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (online.isOn) press({ kind: 'online', what: { do: 'submit' } });
  else press({ kind: app.asking ? 'enter' : 'rename' });
});
for (const last of names().slice(0, 1)) arrive(last);
addEventListener('resize', resize);
for (const name of ['pointerdown', 'pointerup', 'keydown']) addEventListener(name, () => { speaker.wake(); }); // browsers allow no sound before this
addEventListener('keydown', (event) => {
  if ((event.target === input && event.key !== 'Escape') || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return; // a 1 in a name is not the first card
  const does = isEnding() ? { kind: 'skip' } as const : buttons.forKey(event.key);
  if (does === null) return;
  event.preventDefault();
  press(does);
});
resize();
render();
setInterval(step, 1000 / 12);
