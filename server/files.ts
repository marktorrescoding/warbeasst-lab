import { readFile, stat } from 'node:fs/promises';
import { join, normalize } from 'node:path';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';

// The page itself and everything it loads, out of the folder that vite built.
const TYPES: Readonly<Record<string, string>> = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', txt: 'text/plain; charset=utf-8',
  png: 'image/png', ico: 'image/x-icon', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', woff2: 'font/woff2',
};
const SMALLER: ReadonlySet<string> = new Set(['html', 'js', 'css', 'json', 'svg', 'txt']); // text; pictures and sounds are packed already
export type File = { readonly body: Buffer; readonly headers: Readonly<Record<string, string>> };
export type FileOf = (path: string, packed: boolean) => Promise<File | null>;
const press: (plain: Buffer) => Promise<Buffer> = promisify(gzip);

// The file somebody asks for, and what kind it is. Never anything outside the folder.
const placeOf = async (folder: string, name: string): Promise<{ readonly file: string; readonly kind: string; readonly type: string } | null> => {
  const file = normalize(join(folder, name));
  const kind = /\.([a-z0-9]+)$/.exec(name)?.[1] ?? '';
  const type = TYPES[kind];
  if (type === undefined || !file.startsWith(join(folder, '/')) || name.includes('\0')) return null;
  return await stat(file).then((each) => each.isFile(), () => false) ? { file, kind, type } : null;
};

export const filesIn = (folder: string): FileOf => {
  const known = new Map<string, Buffer>(); // the packed ones: packing takes a slow computer a while
  return async (path, packed) => {
    const name = path === '/' ? '/index.html' : path;
    const place = await placeOf(folder, name);
    if (place === null) return null;
    const { file, kind, type } = place;
    const small = packed && SMALLER.has(kind);
    const plain = small ? null : await readFile(file);
    const body = plain ?? known.get(file) ?? await press(await readFile(file));
    if (small) known.set(file, body);
    // What is in assets/ has its contents in its name, so it never changes. The page itself is asked for every time, or nobody would get a new version.
    const age = name.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
    return { body, headers: { 'content-type': type, 'content-length': String(body.length), 'cache-control': age, 'x-content-type-options': 'nosniff', vary: 'accept-encoding', ...(small ? { 'content-encoding': 'gzip' } : {}) } };
  };
};
