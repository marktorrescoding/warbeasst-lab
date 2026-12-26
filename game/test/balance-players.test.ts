import assert from 'node:assert/strict';
import { pageOf } from '../balance/page.ts';
import { TRIES } from '../balance/players.ts';
import { PLAYERS, results } from '../balance/results.ts';
import type { Both, Dated, Player, Results } from '../balance/results.ts';
import { MUTATION_IDS } from '../src/rules/moves.ts';
import { secret, SECRET_IDS } from '../src/rules/secrets.ts';
import { area, AREA_IDS, species, STARTERS, STATS } from '../src/rules/species.ts';
import type { SpeciesId } from '../src/rules/species.ts';
import { check } from './arena.ts';
import { BOTS } from './bots.ts';
import { EVERYONE, has, LINE, look, NOW, partOf, plain, rowIn } from './reading.ts';

const page = pageOf(results, NOW);
const KINDS = ['crosses', 'extinct', 'specials', 'starters', 'wild'];
const { winRates, animals, crosses, starters, mutations, stats } = results;
const alone = (table: Dated & { readonly player: string }): Both<Dated> => ({ [table.player]: table });
// Every table of measurements, by the part of the page it stands in and by player.
const TABLES: readonly (readonly [string, Both<Dated>])[] = [['wins', winRates], ['animals', animals], ['crosses', crosses], ['starters', alone(starters)], ['mutations', alone(mutations)], ['stats', alone(stats)]];
const MEASURED = TABLES.flatMap(([id, tables]) => PLAYERS.flatMap((player) => { const table = tables[player]; return table === undefined ? [] : [{ id, player, table }]; }));

const idsOf = (rows: readonly { readonly id: string }[]): string[] => rows.map(({ id }) => id).toSorted();
const tablesOf = <T>(tables: Both<T>): T[] => PLAYERS.flatMap((player) => tables[player] ?? []);
check('everything measured belongs to something in the game', () => {
  for (const { rows } of tablesOf(winRates)) assert.deepEqual(rows.map(({ kind }) => kind).toSorted(), KINDS);
  for (const { rows } of tablesOf(animals)) assert.deepEqual(idsOf(rows), EVERYONE.toSorted());
  for (const { rows } of tablesOf(crosses)) assert.deepEqual(idsOf(rows), SECRET_IDS.toSorted());
  assert.deepEqual(idsOf(starters.rows), STARTERS.toSorted());
  assert.deepEqual(stats.rows.map(({ stat }) => stat).toSorted(), STATS.toSorted());
  assert.deepEqual(idsOf(mutations.rows), MUTATION_IDS.toSorted());
  for (const { player } of [starters, stats, mutations]) assert.ok(PLAYERS.some((each) => each === player), player);
  const { trial } = results;
  if (trial !== undefined) {
    assert.deepEqual(idsOf(trial.animals), EVERYONE.toSorted());
    assert.deepEqual(trial.kinds.map(({ kind }) => kind).toSorted(), KINDS);
  }
  const days = [results.updated, ...MEASURED.map(({ table: { date } }) => date), ...[...results.testing, ...results.waiting].map(({ since }) => since)];
  for (const day of days) assert.match(day, /^\d{4}-\d\d-\d\d$/);
});
check('every kind has a target, from low to high and under the limit', () => {
  assert.deepEqual(Object.keys(results.targets).toSorted(), KINDS);
  const bands = Object.values(results.targets).flatMap((target) => (target === undefined ? [] : [target.all, target.each ?? target.all]));
  assert.equal(bands.length, 2 * KINDS.length);
  for (const [low = 0, high = 0] of bands) assert.ok(low > 0 && low < high && high <= results.limit, `${low} to ${high}`);
});

const BLANK = { date: '2026-12-22', commit: 'abc1234', note: '' };
const rate = (percent: number | null) => ({ percent, plusMinus: percent === null ? null : 3, lives: percent === null ? null : 480 });
// The measured game alone: these tests bring their own suggested changes, or none.
const PLAIN: Results = { ...results, trial: undefined };
const targets = { ...results.targets, starters: { goal: 'can win', all: [20, 40], each: [20, 40] } };
// The bars of one kind, as one player played it, with the target at 20 to 40.
const barsOf = (player: Player, percent: number | null, from: Partial<Results> = {}): string => {
  const made: Results = { ...PLAIN, targets, winRates: { [player]: { ...BLANK, rows: [{ kind: 'starters', ...rate(percent), plusMinus: 2 }] } }, ...from };
  return plain(/<ul class="bars"><li>.*?<\/li>/s.exec(pageOf(made, NOW))?.[0] ?? '');
};
const VERDICT = /(?:over|under) \d|on target|never won|no target set/i;
check('a win rate of the strong player is judged by its target and by the limit', () => {
  const verdicts: readonly (readonly [number | null, string])[] = [[10, 'under 20%'], [19, 'on target'], [30, 'on target'], [41, 'on target'], [43, 'over 40%'], [90, 'over 40%'], [91, 'over 90%'], [96, 'over 90%'], [null, 'not measured'], [0, 'never won']];
  for (const [percent, words] of verdicts) has(barsOf('strong', percent), `|${words}|`);
  has(barsOf('strong', 30, { targets: { starters: undefined } }), '|no target set|');
  has(partOf(page, 'wins'), 'Red line: 90%');
});
check('a kind that never won is only off target when so many runs should have won', () => {
  const few = { ...BLANK, rows: [{ kind: 'starters', percent: 0, plusMinus: 25, lives: 24 }] };
  has(barsOf('strong', 0, { winRates: { strong: few } }), '|0%|on target|');
});
check('the usual player’s win rates get no verdict', () => {
  for (const percent of [0, 10, 30, 43, 96]) {
    const row = barsOf('usual', percent);
    has(row, `|Usual player|${percent}%|±2 in 480 runs|`, '|Strong player|–|Not measured|');
    assert.doesNotMatch(row, VERDICT);
  }
});

// The page with these numbers for every animal and every special cross. The rest are where they should be.
type Numbers = (id: string) => number | null;
const WILD = AREA_IDS.flatMap((id) => area(id).prey);
const GOOD: ReadonlyMap<string, number> = new Map([...STARTERS.map((id) => [id, 5] as const), ...WILD.map((id) => [id, 15] as const), ...AREA_IDS.map((id) => [area(id).boss, 25] as const), ...SECRET_IDS.map((id) => [id, 60] as const)]);
const well: Numbers = (id) => GOOD.get(id) ?? null;
const but = (changed: Readonly<Record<string, number | null>>): Numbers => (id) => (id in changed ? changed[id] ?? null : well(id));
const animalsOf = (of: Numbers) => ({ ...BLANK, rows: EVERYONE.map((id) => Object.assign(rate(of(id)), { id })) });
const crossesOf = (of: Numbers) => ({ ...BLANK, rows: SECRET_IDS.map((id) => Object.assign(rate(of(id)), { id, stats: LINE })) });
const only = (player: Player, of: Numbers): Results => ({ ...PLAIN, winRates: {}, animals: { [player]: animalsOf(of) }, crosses: { [player]: crossesOf(of) } });
const [ANIMAL, OTHER, CROSS, SECOND] = [STARTERS[0] ?? 'dog', STARTERS[1] ?? 'cat', SECRET_IDS[0] ?? 'dogwolf', SECRET_IDS[1] ?? 'stink'];
const FAR = but({ [ANIMAL]: 97, [CROSS]: 97, [OTHER]: null, [SECOND]: null });

check('a number from fewer than 20 runs is shown but not judged, and never stands at the top', () => {
  const few = (lives: number): Results => {
    const made = crossesOf(but({ [CROSS]: 100, [SECOND]: 0 }));
    return { ...only('strong', well), crosses: { strong: { ...made, rows: made.rows.map((row) => Object.assign(row, { lives })) } } };
  };
  const [thin, firm] = [pageOf(few(19), NOW), pageOf(few(20), NOW)];
  has(rowIn(thin, `cross-${CROSS}`), '|Too few runs|100%|');
  has(rowIn(thin, `cross-${SECOND}`), '|Too few runs|0%|');
  assert.ok(!look(thin).includes('href="#cross'));
  has(partOf(thin, 'crosses'), 'strong player: too few runs of each to rank them');
  has(rowIn(firm, `cross-${CROSS}`), '|Over 90%|100%|');
  assert.ok(look(firm).includes(`href="#cross-${CROSS}"`));
});
check('every animal and every special cross shows how often each player wins, or that nobody has measured it', () => {
  const html = pageOf(only('strong', FAR), NOW);
  has(rowIn(html, `animal-${ANIMAL}`), '|Over 90%|97%|±3|not measured|');
  has(rowIn(html, `cross-${CROSS}`), '|Over 90%|97%|±3|not measured|');
  for (const id of [`animal-${OTHER}`, `cross-${SECOND}`]) has(rowIn(html, id), '|not measured|not measured|');
  for (const id of EVERYONE.slice(2)) has(rowIn(html, `animal-${id}`), `|${well(id) ?? ''}%|±3|not measured|`);
  has(partOf(html, 'animals'), `strong player: strongest ${species(ANIMAL).name} 97%`, '|1 off target|', '480 runs each');
  has(partOf(html, 'crosses'), `strong player: strongest ${secret(CROSS).name} 97%`, ', 1 not measured|', '|1 off target|', '|1 above 70%|');
});
check('the usual player’s numbers are shown, but never marked and never at the top', () => {
  const html = pageOf(only('usual', FAR), NOW);
  has(rowIn(html, `animal-${ANIMAL}`), '|not measured|97%|±3|');
  has(rowIn(html, `cross-${CROSS}`), '|not measured|97%|±3|');
  assert.doesNotMatch(rowIn(html, `animal-${ANIMAL}`) + rowIn(html, `cross-${CROSS}`), VERDICT);
  assert.doesNotMatch(html, /<tbody id="(?:animal|cross)-\w+" class/);
  assert.ok(!look(html).includes('href="#animal-') && !look(html).includes('href="#cross-'));
  has(partOf(html, 'animals'), 'usual player: strongest');
});
check('an old number of the strong player stays, but its verdict goes', () => {
  const html = pageOf(only('strong', FAR), { ...NOW, isOld: () => true });
  has(rowIn(html, `animal-${ANIMAL}`), '|97%|±3|');
  assert.doesNotMatch(rowIn(html, `animal-${ANIMAL}`) + rowIn(html, `cross-${CROSS}`), VERDICT);
  assert.ok(!look(html).includes('href="#animal-') && !look(html).includes('href="#cross-'));
  has(partOf(html, 'wins'), 'not measured on these rules yet');
});
check('whatever is off stands at the top, with a link to its place, unless the ± explains it', () => {
  const [boss, near] = AREA_IDS.map((id) => area(id).boss);
  assert.ok(boss !== undefined && near !== undefined);
  const html = look(pageOf(only('strong', but({ [ANIMAL]: 91.2, [CROSS]: 96, [SECOND]: 46, [boss]: 12, [near]: 18 })), NOW));
  for (const id of [`animal-${ANIMAL}`, `animal-${boss}`, `cross-${CROSS}`, `cross-${SECOND}`]) assert.ok(html.includes(`href="#${id}"`), id);
  for (const id of [`animal-${near}`, `animal-${OTHER}`, `cross-${SECRET_IDS[2] ?? ''}`]) assert.ok(!html.includes(`href="#${id}"`), id);
  has(plain(html), `|${species(ANIMAL).name}|91.2%|Over 90%|`, `|${species(boss).name}|12%|Under 20%|`, '|46%|Under 50%|');
  has(plain(look(pageOf({ ...results, waiting: [{ question: 'Keep it?', since: '2026-12-22' }] }, NOW))), 'keep it?');
  const kinds = { strong: { ...BLANK, rows: [{ kind: 'wild', ...rate(50) }] } };
  has(plain(look(pageOf({ ...only('strong', well), winRates: kinds }, NOW))), '|Wild animals|50%|Over 20%|');
});
const high = (count: number): string => pageOf(only('strong', but(Object.fromEntries(SECRET_IDS.slice(0, count).map((id) => [id, 80])))), NOW);
check('a few special crosses may win more than 70%, but not more than that', () => {
  const [some, many] = [high(5), high(6)];
  assert.match(some, /<span class="pill quiet">5 above 70%<\/span>/);
  assert.match(many, /<span class="pill warn">6 above 70%<\/span>/);
  assert.ok(!look(some).includes('above 70%'));
  has(plain(look(many)), '6 above 70%, at most 5 wanted');
});
check('without the strong player’s numbers the page says so, in the table and at the top', () => {
  const html = pageOf(only('usual', well), NOW);
  has(rowIn(html, `animal-${ANIMAL}`), '|not measured|5%|');
  has(plain(look(html)), 'Not measured with the strong player yet:|Win rates|,|Animals|,|Special crosses|');
  assert.ok(!look(pageOf(only('strong', well), NOW)).includes('href="#animals"'));
});

const isOld = (commit: string): boolean => commit === 'bad0bad';
check('a table measured on older rules says so, and for which player, on its closed heading and at the top', () => {
  assert.ok(!page.includes('ut of date'));
  const tables = { usual: { ...animalsOf(well), commit: 'bad0bad' }, strong: animalsOf(well) };
  const one = pageOf({ ...results, animals: tables }, { ...NOW, isOld });
  has(partOf(one, 'animals'), '|Usual player: out of date|');
  has(plain(look(one)), 'measured on older rules:|Animals|(usual player)|');
  assert.ok(!partOf(one, 'crosses').includes('ut of date'));
  has(partOf(pageOf({ ...results, animals: { ...tables, strong: tables.usual } }, { ...NOW, isOld }), 'animals'), '|Out of date|');
});
check('what balance thought of old numbers goes with them', () => {
  has(partOf(page, 'mutations'), 'Balance’s view');
  assert.ok(!partOf(pageOf(results, { ...NOW, isOld: () => true }), 'mutations').includes('Balance’s view'));
});
const lined = (commit: string | undefined): string => pageOf({ ...PLAIN, crosses: { strong: { ...crossesOf(FAR), commit } } }, NOW);
check('special crosses that are in the game are not called coming, and a line that is not says what the game has', () => {
  assert.doesNotMatch(partOf(lined('abc1234'), 'crosses'), /not in the game yet/);
  const html = lined(undefined);
  has(partOf(html, 'crosses'), 'Proposed, not in the game yet');
  has(rowIn(html, `cross-${CROSS}`), '|97%|', '|6|5|4|3|1.5|1|20.5|', 'in the game now:');
  assert.doesNotMatch(rowIn(html, `cross-${CROSS}`), VERDICT);
});

// The second set of numbers, made up: a wild animal over its target, one with other stats and another ability, one that is far too strong, and one that is fine.
const [OVER, CHANGED, WRONG, FINE] = [WILD[0] ?? 'wolf', WILD[1] ?? 'wolf', WILD[2] ?? 'wolf', WILD[3] ?? 'wolf'];
const tried = (id: SpeciesId) => {
  if (id === OVER) return { id, ...rate(24), provisional: true };
  if (id === CHANGED) return { id, ...rate(15), stats: LINE, ability: { name: 'Juggling', text: 'its antlers break <first>' } };
  return { id, ...rate(id === WRONG ? 97 : 22) };
};
const triedPage = (player: Player): string =>
  pageOf({ ...only('usual', well), trial: { player, date: BLANK.date, note: '', kinds: KINDS.map((kind) => Object.assign(rate(kind === 'extinct' ? 77 : 25), { kind })), animals: EVERYONE.map(tried) } }, NOW);
check('what was measured with the coming changes stands beside what is in the game, and says when it is off', () => {
  const html = triedPage('strong');
  has(rowIn(html, `animal-${OVER}`), '|not measured|15%|±3|Over 20%|Provisional|24%|±3|');
  has(rowIn(html, `animal-${CHANGED}`), '|15%|±3|15%|±3|', '|changes|', 'Juggling instead of', 'its antlers break <first>', 'health 6, now', '20.5 points, now');
  has(rowIn(html, `animal-${WRONG}`), '|Over 90%|97%|');
  has(rowIn(html, `animal-${FINE}`), '|15%|±3|22%|±3|');
  assert.doesNotMatch(rowIn(html, `animal-${FINE}`), /Over|Under|Provisional|changes/);
  has(partOf(html, 'animals'), 'With the suggested change|not in the game yet');
  has(partOf(html, 'wins'), '|77%|Over 30%|');
  assert.doesNotMatch(rowIn(triedPage('usual'), `animal-${WRONG}`), VERDICT);
});
// A special cross that is too weak today: its row is marked, and pressed open it says what is suggested, why, and what that wins.
check('a special cross off its target is marked in its own row, which holds the suggested change and what it wins', () => {
  const suggested = (note: string) => pageOf({ ...only('strong', but({ [CROSS]: 20 })), trial: { player: 'strong', date: BLANK.date, note: '', kinds: [], animals: [], crosses: [{ id: CROSS, ...rate(61), ability: { name: '', text: 'it acts twice after a dodge' }, note }, { id: SECOND, ...rate(60), note: 'Nothing suggested: it is strong enough.' }] } }, NOW);
  const html = suggested('Too weak: it wins 20% of runs.');
  assert.match(html, new RegExp(`<tbody id="cross-${CROSS}" class="(?:warn|bad)"`));
  has(rowIn(html, `cross-${CROSS}`), `|Under ${results.targets['specials']?.each?.[0] ?? 0}%|20%|±3|`, '|61%|±3|', '|changes|', `With the suggested change, ${secret(CROSS).ability}:|It acts twice after a dodge.`, '|Note:|Too weak: it wins 20% of runs.|');
  assert.doesNotMatch(rowIn(html, `cross-${CROSS}`), /instead of/);
  has(rowIn(html, `cross-${SECOND}`), '|not measured|', '|60%|±3|', '|Note:|Nothing suggested: it is strong enough.|');
  assert.doesNotMatch(rowIn(html, `cross-${SECOND}`), /With the suggested change|changes\|/);
  has(partOf(html, 'crosses'), 'With the suggested change|not in the game yet');
  assert.doesNotMatch(rowIn(suggested(''), `cross-${CROSS}`), /Note:/);
  assert.ok(!partOf(pageOf(only('strong', well), NOW), 'crosses').includes('With the suggested change'));
});
check('without a second set of numbers there is no empty column for it', () => {
  for (const id of ['wins', 'animals']) assert.ok(!partOf(pageOf({ ...results, trial: undefined }, NOW), id).includes('With the suggested change'), id);
});

check('the page says how the usual player plays, on which rules each table was measured, and names nobody', () => {
  assert.equal(TRIES.usual, BOTS.careful.imagines);
  has(partOf(page, 'wins'), `The usual player tries each choice ${BOTS.careful.imagines} times`);
  for (const { id, table: { commit } } of MEASURED) has(partOf(page, id), `on rules ${commit ?? 'none'}`);
  assert.doesNotMatch(plain(page), /over 95%|\bnick\b/i);
});
