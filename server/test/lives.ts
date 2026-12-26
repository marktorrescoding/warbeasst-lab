import { RULES } from '../../game/src/rules/balance.ts';
import { forecast } from '../../game/src/rules/force.ts';
import { newGame, options } from '../../game/src/rules/game.ts';
import type { Action, Game } from '../../game/src/rules/game.ts';
import { NO_RECORDS } from '../../game/src/ui/records.ts';
import { NOTHING, onward, placeOf, write } from '../../game/src/ui/save.ts';

// Lives to send to the server. Nobody wins by picking at random, so for a win the player is made of iron while this runs, for the server in the same process too.
export const choose = (game: Game, step: number): Action | undefined => {
  const { scene } = game;
  const list = options(game);
  if (scene.at !== 'fight') return list.find((action) => action.do === 'mutate') ?? list[step % list.length];
  const plans = list.flatMap((action) => (action.do === 'turn' && !action.plan.focus ? [action] : []));
  return plans.toSorted((a, b) => forecast(scene.fight, b.plan) - forecast(scene.fight, a.plan))[0];
};
export const winning = (seed: number): { readonly life: string; readonly game: Game } => {
  let game = newGame(seed);
  const picks: number[] = [];
  while (game.scene.at !== 'won' && picks.length < 4000) {
    const action = game.scene.at === 'spoils' ? options(game)[0] : choose(game, picks.length);
    if (action === undefined) break;
    picks.push(placeOf(game, action));
    game = onward(game, action);
  }
  if (game.scene.at !== 'won') throw new Error('did not win');
  return { life: write({ seed, before: NOTHING, picks }, game, NO_RECORDS, []), game };
};
export const asIron = async <Result>(body: () => Promise<Result>): Promise<Result> => {
  const { player } = RULES.tough;
  Object.assign(RULES.tough, { player: 1e6 });
  try { return await body(); } finally { Object.assign(RULES.tough, { player }); }
};
