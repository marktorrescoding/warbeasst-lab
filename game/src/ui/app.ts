import type { Game } from '../rules/game.ts';
import type { Spare } from './camera.ts';
import type { Effect } from './effects.ts';
import type { Ending } from './ending.ts';
import type { Meal } from './meal.ts';
import type { Ticker } from './news.ts';
import type { Choice } from './page.ts';
import type { Playback } from './playback.ts';
import type { Records } from './records.ts';
import type { poolAfter, Saved } from './save.ts';
import type { Press } from './widgets.ts';

// Everything the page remembers between two steps.
export type App = { name: string | null; asking: boolean; typed: string; game: Game; records: Records; pool: ReturnType<typeof poolAfter>; saved: Saved; choice: Choice; playback: Playback | null; meal: Meal | null; ending: Ending | null; news: Ticker; effects: Effect[]; shake: number; hint: string; over: Press | null; tick: number; brew: number; dots: number; scale: number; spare: Spare };
