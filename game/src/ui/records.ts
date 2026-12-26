import type { Game, Run, Scene } from '../rules/game.ts';
import { AREA_IDS } from '../rules/species.ts';
import type { Creature, Genome } from '../rules/creature.ts';
import type { MutationId } from '../rules/moves.ts';
import type { SpeciesId } from '../rules/species.ts';
import { starsFor, withStars } from './stars.ts';
import type { Starred } from './stars.ts';

// What a player has done over all their lives. It only watches, except for the stars: they decide which animals there are to choose from.
export type Best = { readonly genome: Genome; readonly mutations: readonly MutationId[]; readonly areas: number };
export type Killer = { readonly id: SpeciesId; readonly times: number };
export type Records = {
  readonly lives: number; readonly fights: number; readonly wins: number; // lives: over, by dying, winning or giving up
  readonly best: Best | null;
  readonly killers: readonly Killer[]; // whoever killed you last comes last
  readonly stars: readonly Starred[]; // in the order they were won
};
export const EVERY_AREA = AREA_IDS.length * 2;
export const NO_RECORDS: Records = { lives: 0, fights: 0, wins: 0, best: null, killers: [], stars: [] };

const areasBeaten = ({ beaten }: Run): number => AREA_IDS.reduce((sum, id) => sum + beaten[id], 0);

// Whoever is alive, and how far it has come.
const runOf = (scene: Scene): Best | null => {
  if (scene.at === 'lab' || scene.at === 'won') return null;
  const { creature } = scene.at === 'fight' ? scene.fight.you : scene.self;
  return runBy(creature, areasBeaten(scene.run));
};
const runBy = ({ genome, mutations }: Creature, areas: number): Best => ({ genome, mutations: [...mutations], areas });
export const better = (old: Best | null, run: Best): Best => (old !== null && old.areas >= run.areas ? old : run);
const over = (records: Records, run: Best): Records => ({ ...records, lives: records.lives + 1, best: better(records.best, run) });

const killedBy = (killers: readonly Killer[], id: SpeciesId): Killer[] =>
  [...killers.filter((each) => each.id !== id), { id, times: (killers.find((each) => each.id === id)?.times ?? 0) + 1 }];

// The one that killed you most. On a tie, the latest.
export const nemesisOf = ({ killers }: Records): Killer | null =>
  killers.reduce<Killer | null>((worst, each) => (worst === null || each.times >= worst.times ? each : worst), null);

// One step of the game, looked at from outside.
export const tally = (records: Records, { scene: was }: Pick<Game, 'scene'>, { scene: is }: Pick<Game, 'scene'>): Records => {
  if (was.at !== 'fight') return records;
  if (is.at === 'lab') return { ...over(records, runBy(was.fight.you.creature, areasBeaten(was.run))), killers: killedBy(records.killers, was.fight.foe.creature.genome.body) };
  if (is.at === 'spoils') return { ...records, fights: records.fights + 1 };
  if (is.at === 'won') return { ...over(records, runBy(is.self.creature, EVERY_AREA)), fights: records.fights + 1, wins: records.wins + 1, stars: withStars(records.stars, starsFor(is.self.creature.genome)) };
  return records;
};

// Giving up ends a life, but nothing killed it.
export const givenUp = (records: Records, scene: Scene): Records => {
  const run = runOf(scene);
  return run === null ? records : over(records, run);
};
// A run that new rules cut short is not a life, but what it reached still counts.
export const cutShort = (records: Records, scene: Scene): Records => {
  const run = runOf(scene);
  return run === null || run.areas === 0 ? records : { ...records, best: better(records.best, run) };
};
