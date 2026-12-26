import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

// Passwords and sign-ins. A password is only ever kept as a hash with a salt of its own, and a sign-in as the hash of its token, so that nobody who sees the database can come in with either.
const COST = { N: 16_384, r: 8, p: 1, length: 32 } as const;
export const PASSWORD = { least: 4, most: 40 } as const; // letters. (P)
const derive = (password: string, salt: Buffer): Promise<Buffer> => new Promise((resolve, reject) => {
  scrypt(password.normalize('NFKC'), salt, COST.length, { N: COST.N, r: COST.r, p: COST.p }, (error, key) => { if (error === null) resolve(key); else reject(error); });
});
export const isPassword = (value: unknown): value is string => typeof value === 'string' && value.length >= PASSWORD.least && value.length <= PASSWORD.most;
export const lock = async (password: string): Promise<string> => {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await derive(password, salt)).toString('hex')}`;
};
export const opens = async (password: string, locked: string): Promise<boolean> => {
  const [salt = '', key = ''] = locked.split(':');
  const [made, kept] = [await derive(password, Buffer.from(salt, 'hex')), Buffer.from(key, 'hex')];
  return made.length === kept.length && timingSafeEqual(made, kept);
};

export const newToken = (): string => randomBytes(32).toString('base64url');
export const hashOf = (token: string): string => createHash('sha256').update(token).digest('hex');

// One cookie for each player, so that several can play on one computer. The page itself cannot read it.
const cookieFor = (name: string): string => `player_${Buffer.from(name).toString('hex')}`;
const YEAR = 365 * 24 * 60 * 60;
const setCookie = (name: string, token: string, age: number, safe: boolean): string => `${cookieFor(name)}=${token}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${age}${safe ? '; Secure' : ''}`;
export const cookieWith = (name: string, token: string, safe: boolean): string => setCookie(name, token, YEAR, safe);
export const noCookie = (name: string, safe: boolean): string => setCookie(name, '', 0, safe);
export const tokenIn = (cookies: string | undefined, name: string): string | null => {
  const start = `${cookieFor(name)}=`;
  return (cookies ?? '').split('; ').find((each) => each.startsWith(start))?.slice(start.length) ?? null;
};
