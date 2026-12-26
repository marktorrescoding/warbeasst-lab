import { Online } from '../online/online.ts';
import type { Front } from '../online/online.ts';

// A page that is served without vite.config.ts, or by a vite that started before it changed, knows neither of the two. Then there is no server.
const ADDRESS = typeof SAVES === 'undefined' ? '' : SAVES;
const MADE = typeof BUILT === 'undefined' ? 0 : BUILT;

// Only a page that was built with a server has any of it. Any other gets this instead, and is the game as it always was.
type Guest = Pick<Online, 'arrive' | 'rename' | 'forget' | 'reader' | 'played' | 'tick' | 'press' | 'plan' | 'notice' | 'typing' | 'game' | 'isOn' | 'over' | 'also' | 'page'>;
const nothing = (): void => undefined;
const alone = ({ sitDown, moved, gone }: Front): Guest => ({
  arrive: (name) => { sitDown(name); }, rename: async (from, to) => { moved(from, to); return Promise.resolve(); }, forget: async () => { gone(); return Promise.resolve(); },
  reader: () => nothing, played: nothing, tick: nothing, press: nothing, plan: nothing, page: () => null,
  notice: '', typing: 'nothing', game: null, isOn: false, over: [], also: [],
});
export const onlineFor = (front: Front): Guest => (ADDRESS === '' ? alone(front) : new Online(ADDRESS, MADE, front));
