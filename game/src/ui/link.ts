// The page talking to its server. Whoever plays goes along with every question; that they are signed in is told by a cookie, which this page cannot read.
type Told = { readonly status: number; readonly body: unknown };
type Ways = { readonly body?: object; readonly stop?: AbortSignal };
export type Link = (path: string, name: string, ways?: Ways) => Promise<Told>; // with a body it is sent, without one it is asked for. It fails if there is no answer
export const fieldsOf = (value: unknown): Readonly<Record<string, unknown>> => (typeof value === 'object' && value !== null ? { ...value } : {});

const PATIENCE = 90_000; // a sleeping server takes about a minute to wake
const SMALL = 60_000; // a browser sends no more than this for a page that is closing
const STRANGER = 401;
export const linkTo = (address: string, stranger: (name: string) => void): Link => async (path, name, { body, stop } = {}) => {
  const sent = body === undefined ? null : JSON.stringify(body);
  const signal = AbortSignal.any([AbortSignal.timeout(PATIENCE), ...(stop === undefined ? [] : [stop])]);
  const answer = await fetch(`${address.replace(/\/$/, '')}/api/${path}`, {
    signal, headers: { 'x-player': encodeURIComponent(name), 'content-type': 'application/json' }, ...(sent === null ? {} : { method: 'POST', body: sent, keepalive: sent.length < SMALL }),
  });
  if (answer.status === STRANGER && path !== 'enter') stranger(name);
  return { status: answer.status, body: await answer.json().then((value: unknown) => value, () => null) };
};
