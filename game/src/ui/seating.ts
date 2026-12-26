import { born } from '../rules/creature.ts';
import type { Creature } from '../rules/creature.ts';
import type { Game } from '../rules/game.ts';
import { originOf } from './home.ts';
import { isMutated } from './page.ts';
import type { At } from './page.ts';
import type { Records } from './records.ts';
import { read, relive } from './save.ts';
import type { Seated } from './widgets.ts';

// Who somebody plays as, and where: the animal alive now, or else the last body, or the best they ever had. At home it is where that animal comes from.
export const NOBODY: Seated = { creature: null, place: null };
export const homeland = (creature: Creature): Seated => {
  const { home } = originOf(creature.genome.body);
  return { creature, place: home === 'farm' ? null : `wild ${home}` };
};
const abroad = (creature: Creature, scene: At<'fight'> | At<'spoils'>): Seated => ({ creature, place: `${isMutated(scene) ? 'mutated' : 'wild'} ${scene.hunt.area}` });
export const seatedIn = ({ scene, grave }: Pick<Game, 'scene' | 'grave'>, { best }: Pick<Records, 'best'>): Seated => {
  if (scene.at === 'fight') return abroad(scene.fight.you.creature, scene);
  if (scene.at === 'spoils') return abroad(scene.self.creature, scene);
  if (scene.at !== 'lab') return homeland(scene.self.creature);
  if (grave !== null) return { creature: born(grave.genome, 0, [...grave.mutations]), place: `wild ${grave.area}` };
  return best === null ? NOBODY : homeland(born(best.genome, 0, [...best.mutations]));
};

// Reading a save plays the whole life back, so each is read once. One that cannot be read is nobody yet.
const KNOWN = new Map<string, Seated>();
const MOST = 60;
export const seatedAs = (save: string): Seated => {
  const known = KNOWN.get(save);
  if (known !== undefined) return known;
  if (KNOWN.size > MOST) KNOWN.clear();
  const life = [read(save)].flatMap((saved) => (saved === null ? [] : [relive(saved)]));
  const [seat = NOBODY] = life.map(({ game, records }) => seatedIn(game, records));
  KNOWN.set(save, seat);
  return seat;
};
