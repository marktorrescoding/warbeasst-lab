import type { Game } from '../rules/game.ts';
import type { App } from './app.ts';
import { resumed } from './ending.ts';
import { homeOf } from './home.ts';
import { aimAfter } from './page.ts';
import type { Choice } from './page.ts';
import type { Playback } from './playback.ts';

// A fight between players borrows the page, and the game waits as it was. Only what is being shown makes room: nothing here touches the game or its save.
export type Stage = {
  readonly say: (words: string) => void;
  readonly play: (playback: Playback | null, now: Game) => void; // shows a round; now: how it stands after it
  readonly enter: () => void; readonly rest: () => void; // a fight begins, and is over
  readonly isPlaying: () => boolean;
};
export const stageFor = (app: App): Stage => {
  let held: Choice | null = null; // what you were leaning toward in the game
  const clear = (choice: Choice): void => { Object.assign(app, { choice, playback: null, meal: null, effects: [], shake: 0, ending: resumed(app.game, homeOf(app.game, choice)) }); };
  return {
    say: (words) => { app.hint = words; },
    isPlaying: () => app.playback !== null,
    enter: () => {
      held ??= app.choice;
      clear({ ...held, aim: 'body', focus: false, compare: false, desk: 'shut', bragging: 0 });
    },
    rest: () => {
      clear(held ?? app.choice);
      held = null;
    },
    play: (playback, now) => {
      app.playback = playback;
      if (playback !== null) app.choice = { ...app.choice, focus: false, compare: false, aim: aimAfter(playback.game.scene, now.scene, app.choice.aim) };
    },
  };
};
