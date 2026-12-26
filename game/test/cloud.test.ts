/* eslint-disable no-await-in-loop -- time goes by here one step after another */
import assert from 'node:assert/strict';
import { act, options } from '../src/rules/game.ts';
import { Cloud, ENDED, LOOKING, serverAt, TICKS, WAITS } from '../src/ui/cloud.ts';
import type { Desk, Held, Sent, Server } from '../src/ui/cloud.ts';
import { linkTo } from '../src/ui/link.ts';
import { earnedOf, NOTHING, placeOf, read, relive, write } from '../src/ui/save.ts';
import type { Saved } from '../src/ui/save.ts';
import { check } from './arena.ts';

const textOf = (saved: Saved): string => { const { game, records, pool } = relive(saved); return write(saved, game, records, pool); };
const fresh = (seed: number): string => textOf({ seed, before: NOTHING, picks: [] });

// A server in memory. It can sleep, and it can lose its answer after it has done its work.
class Pretend implements Server {
  readonly saves = new Map<string, Held>();
  isAsleep = false;
  isMute = false;
  asked = 0;
  #wake(): void { this.asked += 1; if (this.isAsleep) throw new Error('asleep'); }
  get = async (name: string): Promise<Held | null> => { this.#wake(); return Promise.resolve(this.saves.get(name) ?? null); };
  put = async (name: string, { save, revision, built, mark }: Sent): Promise<{ revision: number } | { instead: Held }> => {
    this.#wake();
    const now = this.saves.get(name);
    if (now !== undefined && now.revision !== revision) return Promise.resolve({ instead: now });
    this.saves.set(name, { save, built, revision: revision + 1, marks: [mark, ...now?.marks ?? []] });
    if (this.isMute) throw new Error('the answer got lost');
    return Promise.resolve({ revision: revision + 1 });
  };
}
// A browser with the game open. `press` plays one move, `wait` lets time go by.
class Computer {
  readonly stored = new Map<string, string>();
  said: string[] = [];
  readonly cloud: Cloud;
  constructor(server: Server, built = 1) {
    const desk: Desk = {
      text: (name) => this.stored.get(name) ?? '',
      show: (name, save, said) => { this.stored.set(name, textOf(read(save) ?? assert.fail())); this.said.push(said); },
      isResting: () => this.scene === 'lab',
      recall: (key) => this.stored.get(key) ?? null, remember: (key, value) => { this.stored.set(key, value); },
    };
    this.cloud = new Cloud(server, desk, built);
  }
  get text(): string { return this.stored.get('mark') ?? ''; }
  get saved(): Saved { const saved = read(this.text); assert.ok(saved !== null); return saved; }
  get scene(): string { return relive(this.saved).game.scene.at; }
  get fights(): number { return earnedOf(this.text).records.fights; }
  async sitDown(seed: number, seconds = 2): Promise<void> {
    if (this.text === '') this.stored.set('mark', fresh(seed));
    this.cloud.follow('mark');
    await this.wait(seconds);
  }
  async wait(seconds: number): Promise<void> { for (let i = 0; i < seconds * TICKS; i++) { await this.cloud.tick(this.text); } }
  press(times: number, way = 7): void {
    const { saved } = this;
    const picks = [...saved.picks];
    let { game } = relive(saved);
    for (let i = 0; i < times; i++) {
      const action = options(game)[(picks.length * way + i) % options(game).length];
      assert.ok(action !== undefined);
      picks.push(placeOf(game, action));
      game = act(game, action);
    }
    this.stored.set('mark', textOf({ ...saved, picks }));
  }
  // Until a life is going on.
  live(way = 7): void { do this.press(1, way); while (this.scene === 'lab'); }
}

check('a known name on a new computer finds its game, and what is played there comes back', async () => {
  const server = new Pretend();
  const [home, school] = [new Computer(server), new Computer(server)];
  await home.sitDown(1);
  home.press(150);
  await home.wait(WAITS.save + 1);
  assert.equal(server.saves.get('mark')?.save, home.text);
  await school.sitDown(2);
  assert.equal(school.text, home.text);
  school.press(40);
  await school.wait(WAITS.save + 1);
  await home.sitDown(3);
  assert.equal(home.text, school.text);
  assert.deepEqual([...home.said, ...school.said].filter((said) => said !== ''), []);
});
check('it saves after a pause, not after every move, and asks for nothing while nobody plays', async () => {
  const server = new Pretend();
  const home = new Computer(server);
  await home.sitDown(1);
  const { asked } = server;
  for (let i = 0; i < 6; i++) { home.press(1); await home.wait(0.25); }
  await home.wait(WAITS.save + 1);
  assert.equal(server.asked - asked, 1);
  await home.wait(60);
  assert.equal(server.asked - asked, 1);
});
check('a sleeping server costs nothing but the wait: the start page says it is looking, and what was played meanwhile is joined later', async () => {
  const server = new Pretend();
  const [home, school] = [new Computer(server), new Computer(server)];
  await home.sitDown(1);
  home.press(200);
  await home.wait(WAITS.save + 1);
  server.isAsleep = true;
  await school.sitDown(2);
  assert.equal(school.cloud.notice, LOOKING);
  school.live();
  const mine = school.text;
  server.isAsleep = false;
  await school.wait(80);
  assert.equal(school.cloud.notice, '');
  assert.equal(school.text, mine); // nobody's run is changed while they play it
  assert.equal(server.saves.get('mark')?.save, home.text); // and nothing is written over
  const { asked } = server;
  await school.wait(60);
  assert.equal(server.asked, asked);
  while (school.scene !== 'lab') school.press(1);
  const alone = school.fights;
  await school.wait(WAITS.save + 1);
  assert.equal(school.fights, alone + home.fights);
  assert.equal(server.saves.get('mark')?.save, school.text);
  await home.sitDown(3);
  assert.equal(home.text, school.text);
});
check('a server that never answers is asked less and less, and the start page stops saying so', async () => {
  const server = new Pretend();
  server.isAsleep = true;
  const home = new Computer(server);
  await home.sitDown(1, WAITS.looking + 180);
  assert.equal(home.cloud.notice, '');
  assert.ok(server.asked > 5 && server.asked < 12, String(server.asked));
  home.press(5);
  assert.equal(home.saved.picks.length, 5);
});
check('two computers at once: neither writes over the other, and nothing is counted twice, also if an answer gets lost', async () => {
  for (const isMute of [false, true]) {
    const server = new Pretend();
    const [home, school] = [new Computer(server), new Computer(server)];
    await home.sitDown(1);
    home.press(200);
    await home.wait(WAITS.save + 1);
    await school.sitDown(2);
    const both = home.fights;
    home.press(120, 3);
    school.press(130, 5);
    const [one, two] = [home.fights - both, school.fights - both];
    server.isMute = isMute;
    await home.wait(WAITS.save + 1);
    server.isMute = false;
    await school.wait(WAITS.save + 1);
    await school.sitDown(3);
    await home.sitDown(4, 30);
    await school.sitDown(5);
    assert.equal(home.text, school.text);
    assert.equal(home.fights, both + one + two);
  }
});
check('two lives that were both going on: one goes on, and it says that the other ended', async () => {
  const server = new Pretend();
  const [home, school] = [new Computer(server), new Computer(server)];
  await home.sitDown(1);
  home.live();
  await home.wait(WAITS.save + 1);
  server.isAsleep = true;
  await school.sitDown(2);
  school.live(3);
  server.isAsleep = false;
  await school.wait(30);
  await school.sitDown(2);
  assert.deepEqual(school.said, [ENDED]);
  assert.notEqual(school.scene, 'lab');
});
check('a page left open since before the last update keeps its hands off a save made under newer rules', async () => {
  const server = new Pretend();
  const old = new Computer(server, 1);
  await old.sitDown(1);
  const newer = `19-1${old.text.slice(old.text.indexOf(' '))}`;
  server.saves.set('mark', { save: newer, revision: 9, built: 2, marks: [] });
  old.press(3);
  await old.wait(WAITS.save + 1);
  await old.sitDown(1);
  assert.equal(server.saves.get('mark')?.save, newer);
  // The other way round, the old rules are the older ones, and it is simply taken along.
  const next = new Computer(server, 3);
  await next.sitDown(2);
  assert.equal(server.saves.get('mark')?.built, 3);
});
check('a player who was forgotten here leaves no notes behind, so whoever types the name again gets everything, once', async () => {
  const server = new Pretend();
  const home = new Computer(server);
  await home.sitDown(1);
  home.press(200);
  let answer: Promise<void> | null = null; // forgotten while the answer is still on its way
  while (answer === null) answer = home.cloud.tick(home.text);
  home.cloud.follow(null);
  await answer;
  assert.deepEqual([...home.stored].filter(([key, value]) => key !== 'mark' && value !== ''), []);
  const { fights } = home;
  home.stored.delete('mark');
  server.isAsleep = true;
  await home.sitDown(2);
  home.press(150, 3);
  while (home.scene !== 'lab') home.press(1);
  const alone = home.fights;
  assert.ok(fights > 0 && alone > 0);
  server.isAsleep = false;
  await home.wait(90);
  assert.equal(home.fights, fights + alone);
});
check('an answer that is not one is no answer', async () => {
  const real = globalThis.fetch;
  const [asked, strangers]: string[][] = [[], []];
  assert.ok(asked && strangers);
  const answer = (status: number, body: unknown) => { globalThis.fetch = async (at) => { asked.push(at instanceof Request ? at.url : at.toString()); return Promise.resolve(new Response(JSON.stringify(body), { status })); }; };
  try {
    const { get, put } = serverAt(linkTo('https://saves.example/', (name) => { strangers.push(name); }));
    answer(404, {});
    assert.equal(await get("o'mo 2"), null);
    assert.equal(asked[0], 'https://saves.example/api/save');
    for (const [status, body] of [[200, { save: 5 }], [200, 'hello'], [500, {}], [401, {}]] as const) { answer(status, body); await assert.rejects(get('mo')); }
    answer(409, { save: 'x', revision: 4, built: 1, marks: [] });
    assert.deepEqual(await put('mo', { save: 'y', revision: 3, built: 1, mark: 'm' }), { instead: { save: 'x', revision: 4, built: 1, marks: [] } });
    answer(200, { revision: 5 });
    assert.deepEqual(await put('mo', { save: 'y', revision: 4, built: 1, mark: 'm' }), { revision: 5 });
    assert.deepEqual(strangers, ['mo']);
  } finally { globalThis.fetch = real; }
});
