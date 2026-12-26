import { act } from '../rules/game.ts';
import type { Action, Game } from '../rules/game.ts';
import { AREA_IDS } from '../rules/species.ts';
import type { SpeciesId } from '../rules/species.ts';
import { better, NO_RECORDS } from './records.ts';
import type { Killer, Records } from './records.ts';
import { earnedIn, earnedOf, EMPTY, isOutdated, isOver, placeOf, read, relive, together, write } from './save.ts';
import type { Earned, Saved } from './save.ts';
import { withStars } from './stars.ts';

// One player, two computers, and a save on each. This makes one of the two, and nothing that was earned for good is lost.
// `base` is the save both once agreed on, if there was one: it tells which side has moved on, and keeps anything from being counted twice.
type Joined = { readonly save: string; readonly ended: boolean }; // ended: two lives were going on, and only one of them could

// The life that is going on, without the ones before it: what those earned is already in `before`. And what was done in it.
type Life = { readonly start: Omit<Saved, 'picks'>; readonly actions: readonly Action[]; readonly game: Game };
const lifeIn = (saved: Saved): Life => {
  let start: Life['start'] = saved;
  let actions: Action[] = [];
  const { game } = relive(saved, (action, now) => {
    if (isOver(now.game)) {
      const { gift } = now.game.scene.at === 'won' ? start : {}; // still waiting: it is unpacked when the next life begins
      start = { seed: now.game.seed, before: earnedIn(now.game, now.records), ...(gift === undefined ? {} : { gift }) };
      actions = [];
    } else actions.push(action);
  });
  return { start, actions, game };
};

const plus = (mine: number, theirs: number, base: number): number => mine + Math.max(0, theirs - base);
const times = (list: readonly Killer[], id: Killer['id']): number => list.find((each) => each.id === id)?.times ?? 0;
const killersOf = (mine: readonly Killer[], theirs: readonly Killer[], base: readonly Killer[]): Killer[] => {
  const ids = [...new Set([...theirs, ...mine].map(({ id }) => id))]; // whoever killed you last here stays the last
  const latest = (id: Killer['id']): number => mine.findIndex((each) => each.id === id);
  return ids.toSorted((a, b) => latest(a) - latest(b)).map((id) => ({ id, times: plus(times(mine, id), times(theirs, id), times(base, id)) }));
};
const counted = (mine: Records, theirs: Records, base: Records): Records => ({
  lives: plus(mine.lives, theirs.lives, base.lives), fights: plus(mine.fights, theirs.fights, base.fights), wins: plus(mine.wins, theirs.wins, base.wins),
  best: theirs.best === null ? mine.best : better(mine.best, theirs.best), killers: killersOf(mine.killers, theirs.killers, base.killers), stars: withStars(mine.stars, theirs.stars),
});
const pooled = (mine: Earned, theirs: Earned, base: Records): Earned => ({
  mixing: mine.mixing || theirs.mixing, found: [...new Set([...mine.found, ...theirs.found])], grave: mine.grave ?? theirs.grave,
  beaten: together(mine.beaten, theirs.beaten), records: counted(mine.records, theirs.records, base),
});

// The same life once more, from a richer beginning. A pick is a place in a list, and the lists are longer now, so each is looked up again.
const again = ({ start: { seed }, actions, game }: Life, before: Earned, gift: readonly SpeciesId[]): Saved | null => {
  let now = relive({ seed, before, picks: [] }).game;
  const picks: number[] = [];
  for (const action of actions) {
    const place = placeOf(now, action);
    if (place < 0) return null;
    picks.push(place);
    now = act(now, action);
  }
  return JSON.stringify([now.seed, now.scene]) === JSON.stringify([game.seed, game.scene]) ? { seed, before, picks, ...(gift.length > 0 ? { gift } : {}) } : null; // it has to be the same life to the last bone
};

const textOf = (saved: Saved): string => {
  const { game, records, pool } = relive(saved);
  return write(saved, game, records, pool);
};
const isGoing = ({ game }: Life): boolean => !isOver(game);
// How far a life has come: the areas it has beaten, then how long it has lasted. The text only decides between equals, so that both computers decide alike.
const areasIn = ({ scene }: Game): number => ('run' in scene ? AREA_IDS.reduce((sum, id) => sum + scene.run.beaten[id], 0) : 0);
const isAhead = (a: Life, b: Life, first: boolean): boolean => {
  const [far, near] = [[Number(isGoing(a)), areasIn(a.game), a.actions.length], [Number(isGoing(b)), areasIn(b.game), b.actions.length]];
  const at = far.findIndex((each, i) => each !== near[i]);
  return at < 0 ? first : (far[at] ?? 0) > (near[at] ?? 0);
};

const continues = (longer: Saved, shorter: Saved): boolean =>
  longer.seed === shorter.seed && JSON.stringify(longer.before) === JSON.stringify(shorter.before) && shorter.picks.every((pick, i) => longer.picks[i] === pick);

type Read = readonly [text: string, saved: Saved];
const longerOf = ([mine, a]: Read, [theirs, b]: Read): string | null => {
  if (continues(a, b)) return mine;
  return continues(b, a) ? theirs : null;
};

// Somebody who has only just typed a name.
const isBlank = (text: string): boolean => text.split(' ').slice(2).every((piece) => piece === EMPTY);
// One of the two is simply further: the other has not moved since they agreed, or is an earlier moment of the same game.
const further = (mine: string, theirs: string, base: string | null): string | null => {
  const [a, b] = [read(mine), read(theirs)];
  if (b === null || mine === theirs || theirs === base) return mine;
  if (a === null || mine === base || isBlank(mine)) return theirs;
  if (isBlank(theirs)) return mine;
  return isOutdated(mine) || isOutdated(theirs) ? null : longerOf([mine, a], [theirs, b]); // without its picks a run looks like an earlier moment of anything
};

// The life that goes on, with everything the other side had earned.
const enriched = (kept: Life, theirs: Earned, base: Records): Saved => {
  const { before, gift = [] } = kept.start;
  const all = pooled(before, theirs, base);
  if (!isGoing(kept)) return { seed: kept.start.seed, before: { ...all, beaten: together(all.beaten, gift) }, picks: [] };
  const waiting = together(gift, all.beaten).filter((id) => !before.beaten.includes(id)); // for the next life, as this one has begun
  const richer = { ...all, beaten: before.beaten };
  // A last body may change a life that has gone past it. Then this life keeps the one it had.
  const saved = again(kept, richer, waiting) ?? again(kept, { ...richer, grave: before.grave }, waiting);
  if (saved === null) throw new Error('the same life went another way');
  return saved;
};
const recordsAt = (base: string | null): Records => (base === null || read(base) === null ? NO_RECORDS : earnedOf(base).records);

export const join = (mine: string, theirs: string, base: string | null): Joined => {
  const one = further(mine, theirs, base);
  if (one !== null) return { save: one, ended: false };
  const [here, there] = [mine, theirs].map((text) => lifeIn(read(text) ?? { seed: 0, before: earnedOf(text), picks: [] }));
  if (here === undefined || there === undefined) return { save: mine, ended: false };
  const [kept, given] = isAhead(here, there, mine < theirs) ? [here, theirs] : [there, mine];
  return { save: textOf(enriched(kept, earnedOf(given), recordsAt(base))), ended: isGoing(here) && isGoing(there) };
};
