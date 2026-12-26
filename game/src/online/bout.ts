import { born, titleOf } from '../rules/creature.ts';
import type { Side } from '../rules/fight.ts';
import { newGame } from '../rules/game.ts';
import type { Game } from '../rules/game.ts';
import type { Champion } from '../versus/champion.ts';
import type { Match } from '../versus/wire.ts';
import type { Page, Showing, Versus } from '../ui/page.ts';
import { cards } from '../ui/page.ts';

// A fight between players, put on as a fight of the game. The run in it is a stand-in: nothing of it is ever saved, and nobody earns anything.
export const gameOf = ({ place, fight }: Match): Game => {
  const times = Number(place.mutated); // how often each area was beaten: that is what makes it a mutated one
  const run = { dna: 0, heals: 0, beaten: { woods: times, mountains: times, jungle: times, savanna: times, tundra: times, delta: times }, last: place.area, trophies: [], bosses: [], offer: [], eaten: {}, stays: {}, rallied: false, rare: [] };
  return { ...newGame(1), scene: { at: 'fight', run, hunt: { area: place.area, step: 0, foes: [] }, fight } };
};
export const calledOf = ({ name, genome, mutations }: Pick<Champion, 'name' | 'genome' | 'mutations'>): string => (name === '' ? titleOf(born(genome, 0, [...mutations])) : name);

const LATE = 20; // seconds left when it is time to say so
const nameOf = ({ sides, fight }: Match, side: Side): string => (sides[side].animal === '' ? titleOf(fight[side].creature) : sides[side].animal);
const wordsFor = ({ sides: { foe }, chosen, round }: Match, left: number): string => {
  if (chosen.you) return `waiting for ${foe.player}`;
  if (left <= LATE) return `${left} seconds left. Then the computer chooses for you`;
  if (foe.computer) return `the computer plays for ${foe.player}`;
  if (chosen.foe) return `${foe.player} has chosen`;
  return round === 0 ? `${foe.player} is here. Choose your move` : '';
};
export const versusOf = (match: Match, left: number): Versus => ({
  place: `${match.sides.you.player} against ${match.sides.foe.player}`, words: wordsFor(match, left), waits: match.chosen.you,
  names: { you: nameOf(match, 'you'), foe: nameOf(match, 'foe') }, levels: { you: match.sides.you.level, foe: match.sides.foe.level },
});

// The end: the loser stays where it fell, and there is only the way back.
export const lying = ({ winner }: Match): NonNullable<Showing['doing']> =>
  ({ you: { kind: winner === 'you' ? 'waiting' : 'fallen' }, foe: { kind: winner === 'foe' ? 'waiting' : 'fallen' } });
export const resultPage = (page: Page, match: Match): Page => {
  const [mine, theirs] = [nameOf(match, 'you'), nameOf(match, 'foe')];
  const words = match.winner === 'you' ? `you win. ${mine} beat ${theirs}` : `you lose. ${theirs} beat ${mine}`;
  return {
    ...page, alt: words,
    widgets: [
      ...cards([{ icon: 'back', title: 'back', press: { kind: 'online', what: { do: 'leave' } }, hint: 'your animal is alive and well for the next fight' }]),
      ...page.widgets.filter(({ kind }) => kind !== 'card' && kind !== 'words'),
      { kind: 'words', x: 292, y: 230, words },
    ],
  };
};
