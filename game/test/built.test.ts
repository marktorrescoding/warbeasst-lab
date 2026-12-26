import assert from 'node:assert/strict';
import { build } from 'vite';
import { NOTHING, relive } from '../src/ui/save.ts';
import { check } from './arena.ts';

// The whole page as it is built, with or without the address of a server.
const pageFor = async (address: string | null): Promise<string> => {
  const { VITE_SAVES: was } = process.env;
  if (address === null) delete process.env['VITE_SAVES'];
  else process.env['VITE_SAVES'] = address;
  try {
    const made = await build({ logLevel: 'silent', build: { write: false, copyPublicDir: false, rolldownOptions: { input: 'index.html' } } });
    assert.ok('output' in made);
    return made.output.map((file) => (file.type === 'chunk' ? file.code : String(file.source))).join('\n');
  } finally {
    delete process.env['VITE_SAVES'];
    if (was !== undefined) process.env['VITE_SAVES'] = was;
  }
};
// Words that only the sync uses, in the code itself and in what it says.
const TRACES = ['/api/', 'x-player', 'your password', 'dogwolfshittyboy-won:', 'dogwolfshittyboy-signed:', 'wants to fight', 'name your animal', 'dogwolfshittyboy-server:', 'dogwolfshittyboy-sent:', 'looking for your saved game', 'two games joined', 'keepalive', 'pagehide', 'somebody else is always first', 'the same life went another way'];
check('a page built without a server, as for the artifact, has nothing about one in it', async () => {
  const page = await pageFor(null);
  assert.ok(page.includes('dogwolfshittyboy-players')); // it is the game
  assert.deepEqual(TRACES.filter((trace) => page.includes(trace)), []);
});
check('a page built with one has all of it, so the check above looks for the right things', async () => {
  const page = await pageFor('https://saves.example');
  assert.deepEqual(TRACES.filter((trace) => !page.includes(trace)), []);
  assert.ok(page.includes('https://saves.example'));
});
const never = (): never => assert.fail();
check('a page that was never told whether there is a server plays on without one', async () => {
  assert.deepEqual([typeof SAVES, typeof BUILT], ['undefined', 'undefined']); // as here, where no build has filled them in
  const { onlineFor } = await import('../src/ui/keeper.ts');
  const did: string[] = [];
  const saved = { seed: 1, before: NOTHING, picks: [] };
  const online = onlineFor({ app: { name: null, asking: true, saved, ...relive(saved) }, isIdle: never, type: never, typed: never, say: never, play: never, enter: never, rest: never, isPlaying: never,
    sitDown: (name) => { did.push(name); }, moved: (from, to) => { did.push(`${from} ${to}`); }, gone: () => { did.push('gone'); } });
  online.arrive('mark');
  online.tick();
  online.played();
  await online.rename('mark', 'will');
  await online.forget('will');
  assert.deepEqual(did, ['mark', 'mark will', 'gone']); // all of it at once, in this browser
  assert.deepEqual([online.isOn, online.game, online.notice, online.also, online.over, online.typing], [false, null, '', [], [], 'nothing']);
});
