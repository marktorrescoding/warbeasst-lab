import type { Speaker } from '../sound/speaker.ts';
import type { VoiceName } from '../sound/voices.ts';
import type { App } from './app.ts';
import { isShowing, noiseOfEnding, older, slams } from './ending.ts';
import { chimeFor, thumps } from './levelup.ts';
import { chew, noiseOf, saysOf } from './meal.ts';
import type { Meal } from './meal.ts';
import { tell } from './news.ts';

// One step of whatever is being shown after a turn: what was earned, dinner, or the end of a run.
type Hands = { readonly speaker: Speaker; readonly say: (voice: VoiceName) => void; readonly isCalm: () => boolean };
export const stepsFor = (app: App, { speaker, say, isCalm }: Hands): { readonly news: () => void; readonly meal: (meal: Meal) => void; readonly ending: () => void } => {
  const news = (): void => {
    const [first] = app.news.list;
    const chime = chimeFor(app.news);
    if (first?.kind === 'words') app.hint = first.words;
    if (chime !== null) say(chime);
    if (thumps(app.news) && !isCalm()) app.shake = 4;
    app.news = tell(app.news);
  };
  return {
    news,
    meal: (meal) => {
      app.meal = chew(meal);
      app.effects.push(...saysOf(app.meal));
      speaker.play(noiseOf(app.meal));
    },
    ending: () => {
      speaker.play(noiseOfEnding(app.ending));
      if (slams(app.ending)) app.shake = 4;
      app.ending = older(app.ending);
      if (!isShowing(app.ending)) news();
    },
  };
};
