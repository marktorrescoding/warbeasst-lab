import { born } from '../rules/creature.ts';
import type { Creature, Genome } from '../rules/creature.ts';
import type { Game } from '../rules/game.ts';
import { MUTATION_IDS } from '../rules/moves.ts';
import type { MoveId, MutationId } from '../rules/moves.ts';
import { area, AREA_IDS, STARTERS } from '../rules/species.ts';
import type { SpeciesId } from '../rules/species.ts';

// An animal that is kept for fights between players, exactly as it was at the end of its run.
export type Champion = {
  readonly key: string; // which life it was: the same animal is never kept twice
  readonly name: string; // what its player calls it, or nothing
  readonly level: number;
  readonly genome: Genome; readonly mutations: readonly MutationId[]; readonly xp: Readonly<Record<MoveId, number>>; readonly meals: number;
};
const LEVEL = 6; // of everybody who has beaten every area
const EVERYONE: readonly SpeciesId[] = [STARTERS, ...AREA_IDS.map((id) => area(id).prey), AREA_IDS.map((id) => area(id).boss)].flat();
const GENES = ['head', 'body', 'legs', 'tail', 'senses', 'special'] as const;

// Which animals are kept: only those that beat the game (Nick). Everything else about these fights works for any.
const keptIn = ({ scene }: Pick<Game, 'scene'>): Creature | null => (scene.at === 'won' ? scene.self.creature : null);
export const championIn = (game: Pick<Game, 'scene'>, key: string, name = ''): Champion | null => {
  const creature = keptIn(game);
  if (creature === null) return null;
  const { genome, mutations, xp, meals } = creature;
  return { key, name, level: LEVEL, genome, mutations: [...mutations], xp: { ...xp }, meals };
};
export const creatureOf = ({ genome, mutations, xp, meals }: Champion): Creature => ({ ...born(genome, 0, [...mutations]), xp: { ...xp }, meals });

// What comes over the wire or out of the database: only what today's rules know. An animal from other rules may have something that is gone.
const fieldsOf = (value: unknown): Readonly<Record<string, unknown>> => (typeof value === 'object' && value !== null ? { ...value } : {});
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const genomeFrom = (value: unknown): Genome | null => {
  const genes = fieldsOf(value);
  const known = GENES.flatMap((gene) => EVERYONE.filter((id) => id === genes[gene]));
  const [head, body, legs, tail, senses, special] = known;
  if (known.length !== GENES.length || head === undefined || body === undefined || legs === undefined || tail === undefined || senses === undefined || special === undefined) return null;
  return { head, body, legs, tail, senses, special };
};
const killsFrom = (value: unknown): Champion['xp'] => {
  const made = fieldsOf(value);
  const count = (id: MoveId): number => { const times = made[id]; return isCount(times) ? times : 0; };
  const [bite = 0, leg = 0, body = 0, call = 0, special = 0, guard = 0] = (['bite', 'leg', 'body', 'call', 'special', 'guard'] as const).map(count);
  return { bite, leg, body, call, special, guard };
};
export const championFrom = (value: unknown): Champion | null => {
  const { key, name, level, genome: genes, mutations: grown, xp, meals } = fieldsOf(value);
  const genome = genomeFrom(genes);
  if (typeof key !== 'string' || typeof name !== 'string' || !isCount(level) || !isCount(meals) || genome === null) return null;
  const list: readonly unknown[] = Array.isArray(grown) ? grown : [];
  return { key, name, level, genome, mutations: list.flatMap((each) => MUTATION_IDS.filter((id) => id === each)), xp: killsFrom(xp), meals };
};
