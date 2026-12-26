import type { Server } from 'node:http';
import { after, test } from 'node:test';
import { serve } from '../app.ts';
import { Ring } from '../ring.ts';
import { Memory } from '../store.ts';
import type { Store } from '../store.ts';

// A server to test with: its own clock, its own dice, and pages that ask as a browser would.
const open: Server[] = [];
after(() => { for (const server of open) { server.closeAllConnections(); server.close(); } });
export const check = (name: string, body: () => Promise<void>): void => { void test(name, body); };
type Said = { readonly status: number; readonly body: Readonly<Record<string, unknown>> };
const fieldsOf = (value: unknown): Readonly<Record<string, unknown>> => (typeof value === 'object' && value !== null ? { ...value } : {});

type Ways = { readonly player?: string; readonly body?: object | string; readonly headers?: Readonly<Record<string, string>> };
const sending = (body: Ways['body']): RequestInit => (body === undefined ? {} : { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) });
export const start = async (make: (now: () => number) => Store = (now) => new Memory(now), seed = 7) => {
  const clock = { now: 1_000_000_000 };
  const now = (): number => clock.now;
  const store = make(now);
  let count = seed;
  const ring = new Ring({ now, seed: () => count++ });
  const server = serve({ store, ring, now });
  open.push(server);
  await new Promise<void>((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  const at = server.address();
  if (at === null || typeof at === 'string') throw new Error('no port');
  const url = `http://127.0.0.1:${at.port}`;
  // One browser: it keeps its cookies.
  const browser = (address = '1.1.1.1') => {
    const cookies = new Map<string, string>();
    const raw = async (path: string, { player = '', body, headers = {} }: Ways = {}): Promise<Response> => {
      const own = { cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join('; '), ...(body === undefined ? {} : { origin: url }) };
      const answer = await fetch(`${url}/api/${path}`, {
        ...sending(body),
        headers: { 'x-player': encodeURIComponent(player), 'x-forwarded-for': `9.9.9.9, ${address}`, ...own, ...headers },
      });
      for (const cookie of answer.headers.getSetCookie()) {
        const [, name = '', value = ''] = /^([^=]+)=([^;]*)/.exec(cookie) ?? [];
        cookies.set(name, value);
      }
      return answer;
    };
    const ask = async (path: string, ways: Ways = {}): Promise<Said> => { const answer = await raw(path, ways); return { status: answer.status, body: fieldsOf(await answer.json()) }; };
    const enter = (name: string, password: string, isNew = false): Promise<Said> => ask('enter', { body: { name, password, isNew } });
    return { cookies, raw, ask, enter };
  };
  return { url, store, ring, clock, browser };
};
export const statusOf = async (answer: Promise<Said>): Promise<number> => (await answer).status;
