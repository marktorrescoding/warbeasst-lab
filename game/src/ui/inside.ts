import { paintBeast } from './beast.ts';
import type { Brush } from './brush.ts';
import type { Spare } from './camera.ts';
import { paintEffect } from './effects.ts';
import type { Effect } from './effects.ts';
import { paintBehind } from './ending.ts';
import type { Ending } from './ending.ts';
import { paintMeal } from './meal.ts';
import type { Meal } from './meal.ts';
import { paintMood } from './moods.ts';
import type { Page } from './page.ts';
import type { Playback } from './playback.ts';
import { paintRemains } from './remains.ts';

// Everything that lives in the place itself: animals, what hangs around them, blows and dinner.
type Now = { readonly tick: number; readonly calm: boolean; readonly away: boolean; readonly spare: Spare; readonly ending: Ending | null; readonly playback: Playback | null; readonly effects: readonly Effect[]; readonly meal: Meal | null };
export const paintInside = (inside: Brush, page: Page, { tick, calm, away, spare, ending, playback, effects, meal }: Now): void => {
  paintRemains(inside, page.remains, tick, calm);
  if (ending !== null && playback === null && !away) paintBehind(inside, ending, calm);
  for (const beast of page.beasts) {
    const around = paintBeast(inside, beast, { zoom: page.zoom, spare });
    for (const status of beast.moods) paintMood(inside, status, around, calm ? 8 : tick);
  }
  if (away) return;
  for (const effect of effects) paintEffect(inside, effect);
  if (meal !== null) paintMeal(inside, meal);
};
