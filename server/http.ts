import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import { LONGEST_SAVE, nameFrom } from './said.ts';
import type { Fields } from './said.ts';
import type { FileOf } from './files.ts';

// What every request and every answer have in common.
export type Answer = { readonly status: number; readonly body: object; readonly cookie?: string };
export type Asked = { readonly request: IncomingMessage; readonly url: URL; readonly said: Fields; readonly stop: AbortSignal }; // stop: the page is gone
export const say = (status: number, body: object = {}): Answer => ({ status, body });
export const NOTHING = say(404, { error: 'nothing here' });
export const WRONG = say(400, { error: 'not understood' });
export const LATE = say(409, { error: 'too late' });
export const OFTEN = say(429, { error: 'too often' });

export const bodyOf = async (request: IncomingMessage): Promise<string | null> => {
  const pieces: Buffer[] = [];
  let size = 0;
  for await (const piece of request) {
    if (!(piece instanceof Buffer)) return null;
    size += piece.length;
    if (size > LONGEST_SAVE + 500) return null;
    pieces.push(piece);
  }
  return Buffer.concat(pieces).toString('utf8');
};
// Render sits behind Cloudflare, which says who the visitor is. Elsewhere it is the address the hosting put last. Whoever fakes this only gets around the limits.
export const addressOf = ({ headers, socket }: IncomingMessage): string => String(headers['cf-connecting-ip'] ?? headers['x-forwarded-for'] ?? socket.remoteAddress ?? '').split(',').at(-1)?.trim() ?? '';
export const isSafe = ({ headers }: IncomingMessage): boolean => headers['x-forwarded-proto'] === 'https';
// A browser says which page sends something. Another site's page may not.
export const isOwn = ({ headers: { origin, host } }: IncomingMessage): boolean => {
  try { return origin !== undefined && new URL(origin).host === host; } catch { return false; }
};
export const playerIn = ({ headers }: IncomingMessage, url: URL): string | null => {
  try { return nameFrom(decodeURIComponent(String(headers['x-player'] ?? url.searchParams.get('player') ?? ''))); } catch { return null; }
};

const reply = (response: ServerResponse, { status, body, cookie }: Answer): void => {
  response.writeHead(status, { 'cache-control': 'no-store', 'content-type': 'application/json', ...(cookie === undefined ? {} : { 'set-cookie': cookie }), ...(status === 413 ? { connection: 'close' } : {}) });
  response.end(JSON.stringify(body));
};
const show = async ({ method = '', headers }: IncomingMessage, response: ServerResponse, path: string, files: FileOf | undefined): Promise<void> => {
  const packed = headers['accept-encoding']?.includes('gzip') ?? false;
  const file = ['GET', 'HEAD'].includes(method) ? await files?.(decodeURIComponent(path), packed) ?? null : null;
  if (file === null) {
    reply(response, NOTHING);
    return;
  }
  response.writeHead(200, file.headers);
  response.end(method === 'HEAD' ? undefined : file.body);
};
export const listenWith = (answer: (request: IncomingMessage, url: URL, stop: AbortSignal) => Promise<Answer>, files?: FileOf): Server => createServer({ requestTimeout: 30_000 }, (request, response) => {
  const stop = new AbortController();
  response.on('close', () => { stop.abort(); });
  const handle = async (): Promise<void> => {
    const url = new URL(request.url ?? '/', 'http://here');
    if (url.pathname.startsWith('/api/')) reply(response, await answer(request, url, stop.signal));
    else await show(request, response, url.pathname, files);
  };
  handle().catch((error: unknown) => {
    console.error(error instanceof Error ? error.stack : 'failed'); // never what was sent
    if (!response.headersSent) reply(response, say(500, { error: 'try again later' }));
  });
});
