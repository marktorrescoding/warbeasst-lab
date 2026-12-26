import { options } from '../game/src/rules/game.ts';
import type { Game } from '../game/src/rules/game.ts';
import { onward, read, relive } from '../game/src/ui/save.ts';
import { championIn } from '../game/src/versus/champion.ts';
import type { Champion } from '../game/src/versus/champion.ts';

// A page that says its animal has won sends the life itself, and it is played once more here. So nobody can send an animal that never won.
// The free computer at Render is slow, and fights are going on meanwhile: it is done in small pieces, one life at a time.
const PIECE = 20; // milliseconds
export const LONGEST = 5000; // moves in one life
const breath = (): Promise<void> => new Promise((resolve) => { setImmediate(resolve); });

export const winnerIn = async (life: string, name = ''): Promise<Champion | null> => {
  const saved = read(life);
  if (saved === null || saved.picks.length > LONGEST) return null;
  let game: Game = relive({ ...saved, picks: [] }).game;
  let began = performance.now();
  for (const place of saved.picks) {
    const action = options(game)[place];
    if (action === undefined || game.scene.at === 'won') return null;
    game = onward(game, action);
    if (performance.now() - began < PIECE) continue;
    await breath(); // eslint-disable-line no-await-in-loop -- letting the others have their turn is the point
    began = performance.now();
  }
  return championIn(game, String(saved.seed), name);
};

// One after the other, whoever asks.
export class Queue {
  #last: Promise<unknown> = Promise.resolve();
  #length = 0;
  get length(): number { return this.#length; }
  add<Result>(job: () => Promise<Result>): Promise<Result> {
    this.#length += 1;
    const mine = this.#last.then(job).finally(() => { this.#length -= 1; });
    this.#last = mine.catch(() => undefined);
    return mine;
  }
}
