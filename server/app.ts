import type { IncomingMessage, Server } from 'node:http';
import { championFrom } from '../game/src/versus/champion.ts';
import type { Champion } from '../game/src/versus/champion.ts';
import type { Rival, Stable } from '../game/src/versus/wire.ts';
import { Door } from './door.ts';
import type { FileOf } from './files.ts';
import { bodyOf, isOwn, LATE, listenWith, NOTHING, OFTEN, playerIn, say, WRONG } from './http.ts';
import type { Answer, Asked } from './http.ts';
import { Limit } from './limits.ts';
import { Queue, winnerIn } from './replay.ts';
import type { Ring } from './ring.ts';
import { deedFrom, keyFrom, nameFrom, parsed, saveFrom, sentFrom } from './said.ts';
import type { Store } from './store.ts';

// The one server: it hands out the page, keeps the players and their saves, and runs the fights between them.
export const LIMITS = { asks: 900, minute: 60_000, hold: 20_000, queue: 30 } as const; // asks: a minute for each player, hold: how long a page is kept waiting for news, queue: lives that wait to be played back
type Options = { readonly store: Store; readonly ring: Ring; readonly files?: FileOf; readonly now?: () => number };
type House = Pick<Options, 'store' | 'ring'> & { readonly door: Door; readonly queue: Queue };
type Handler = (house: House, name: string, asked: Asked) => Promise<Answer> | Answer;

const known = (list: readonly unknown[]): readonly Champion[] => list.map((each) => championFrom(each)).filter((each) => each !== null);
const ORDER = { here: 0, fighting: 1, away: 2 } as const;
const hereIs = (ring: Ring, name: string): Rival['here'] => {
  if (ring.isFighting(name)) return 'fighting';
  return ring.isHere(name) ? 'here' : 'away';
};
const stable = async ({ store, ring }: House, name: string): Promise<Stable> => {
  const [mine, latest] = await Promise.all([store.championsOf(name), store.latest()]);
  const rivals = latest.filter(({ player }) => player !== name).flatMap(({ player, animal }): Rival[] => known([animal]).map((each) => ({ name: player, here: hereIs(ring, player), animal: each })));
  return { mine: known(mine), rivals: rivals.toSorted((a, b) => ORDER[a.here] - ORDER[b.here]) };
};
const won: Handler = async ({ store, queue }, name, { said }) => {
  const [life, called] = [saveFrom(said['life']), said['name'] === '' ? '' : nameFrom(said['name'])];
  if (life === null || called === null) return WRONG;
  const [, key = ''] = life.split(' ');
  if (known(await store.championsOf(name)).some((each) => each.key === key)) return say(200, { key });
  if (queue.length >= LIMITS.queue) return say(503, { error: 'busy' });
  const champion = await queue.add(() => winnerIn(life, called));
  if (champion === null) return say(422, { error: 'it did not win' });
  await store.keep(name, champion);
  return say(200, { key: champion.key });
};
const act: Handler = async ({ store, ring }, name, { said }) => {
  const deed = deedFrom(said);
  if (deed === null) return WRONG;
  const mine = 'key' in deed ? known(await store.championsOf(name)).find(({ key }) => key === deed.key) ?? null : null;
  const [theirs = null] = 'to' in deed ? known(await store.championsOf(deed.to)) : [];
  const reply = ring.act(name, deed, mine, theirs);
  if (reply === 'done') return say(200, ring.view(name));
  return reply === 'late' ? LATE : WRONG;
};
const HANDLERS: Readonly<Record<string, Handler>> = {
  'GET /api/save': async ({ store }, name) => { const kept = await store.get(name); return kept === null ? NOTHING : say(200, kept); },
  'POST /api/save': async ({ store }, name, { said }) => {
    const sent = sentFrom(said);
    if (sent === null) return WRONG;
    const outcome = await store.put(name, sent);
    return 'instead' in outcome ? say(409, outcome.instead) : say(200, outcome);
  },
  'POST /api/won': won,
  'POST /api/call': async ({ store }, name, { said }) => {
    const [key, called] = [keyFrom(said['key']), nameFrom(said['name'])];
    if (key === null || called === null) return WRONG;
    return await store.call(name, key, called) ? say(200) : NOTHING;
  },
  'GET /api/stable': async (house, name) => say(200, await stable(house, name)),
  'GET /api/live': async ({ ring }, name, { url, stop }) => {
    await ring.wait(name, Number(url.searchParams.get('after')), LIMITS.hold, stop);
    return say(200, ring.view(name));
  },
  'POST /api/act': act,
  'POST /api/rename': async ({ store, ring, door }, name, { request, said }) => {
    const to = nameFrom(said['to']);
    if (to === null) return WRONG;
    if (ring.isFighting(name)) return LATE;
    if (!await store.rename(name, to)) return say(409, { error: 'taken' });
    door.close(name);
    return door.welcome(to, request);
  },
  'POST /api/forget': ({ door }, name, { request }) => door.forget(name, request),
};
const handlerFor = (verb: string): Handler | null => (Object.hasOwn(HANDLERS, verb) ? HANDLERS[verb] ?? null : null);

export const serve = ({ store, ring, files, now = Date.now }: Options): Server => {
  const house: House = { store, ring, door: new Door(store, now), queue: new Queue() };
  const asks = new Limit(LIMITS.asks, LIMITS.minute, now);

  const forPlayer = async (verb: string, name: string, asked: Asked): Promise<Answer> => {
    const handler = handlerFor(verb);
    if (handler === null) return NOTHING;
    if (!await house.door.knows(name, asked.request)) return say(401, { error: 'sign in first' });
    if (!asks.take(name)) return OFTEN;
    if (!asked.stop.aborted) ring.see(name);
    return handler(house, name, asked);
  };
  const answer = async (request: IncomingMessage, url: URL, stop: AbortSignal): Promise<Answer> => {
    const isSent = request.method === 'POST';
    const verb = `${request.method ?? ''} ${url.pathname}`;
    if (verb === 'GET /api/health') return say(200, { ok: true });
    if (isSent && !isOwn(request)) return say(403, { error: 'only from the game' });
    const body = isSent ? await bodyOf(request) : '';
    if (body === null) return say(413, { error: 'too big' });
    const asked = { request, url, said: parsed(body), stop };
    if (verb === 'POST /api/enter') return house.door.enter(asked);
    const name = playerIn(request, url);
    if (name === null) return NOTHING;
    return verb === 'GET /api/who' ? house.door.who(name, request) : forPlayer(verb, name, asked);
  };
  return listenWith(answer, files);
};
