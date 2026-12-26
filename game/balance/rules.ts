import { RULES } from '../src/rules/balance.ts';
import { born, builds, purebred, statOf } from '../src/rules/creature.ts';
import type { Creature, Genome } from '../src/rules/creature.ts';
import { CARRIES } from '../src/rules/crossing.ts';
import type { Line } from '../src/rules/crossing.ts';
import { mutation, MUTATION_IDS, PARTS, SLOTS, STATUSES } from '../src/rules/moves.ts';
import type { MutationId } from '../src/rules/moves.ts';
import { bossesOf, isShy, lastBossOf } from '../src/rules/pack.ts';
import { secret, SECRET_IDS } from '../src/rules/secrets.ts';
import type { SecretId } from '../src/rules/secrets.ts';
import { area, AREA_IDS, species, STATS } from '../src/rules/species.ts';
import type { AreaId, SpeciesId } from '../src/rules/species.ts';
import type { History } from './history.ts';
import { counted, detail, facts, illustrated, named, pill, said, sentence, sub, table, text } from './html.ts';
import type { Block, Cell, Row } from './html.ts';
import { EVERYONE, fights, kindOf, mostOf, nameOf, runsEach, stamp, strength } from './measured.ts';
import { animalImage, crossImage } from './pictures.ts';
import { alone, ends, endsOfBest, highOnes, isJudged, judge, judgedRows, offIn, PLAYER_NAMES, rateOf, stale, WON, wonCells } from './players.ts';
import { PLAYERS } from './results.ts';
import type { Band, Both, Dated, Rate, Results } from './results.ts';
import { changesOf, crossTrial, TRIAL_COLUMN, trialCell, worstOf } from './trial.ts';
import { abilityOf, capital, causesOf, lastsWords, mutationWords, perksWords, round, share, SOON, STATUS_WORDS } from './words.ts';

// The tables of what is a rule, straight from the game.
const statsOf = (beast: Creature): Line => ({ health: statOf(beast, 'health'), attack: statOf(beast, 'attack'), defense: statOf(beast, 'defense'), speed: statOf(beast, 'speed'), dodge: statOf(beast, 'dodge'), senses: statOf(beast, 'senses') });
const pointsOf = (beast: Creature): number => STATS.reduce((sum, stat) => sum + statOf(beast, stat), 0);
const between = (values: readonly number[]): string => { const [low, high] = [round(Math.min(...values)), round(Math.max(...values))]; return low === high ? low : `${low}–${high}`; };
const KIND_WORDS = { starters: 'Farm', wild: 'Wild', extinct: 'Extinct' } as const;
const homeOf = (id: SpeciesId): string | null => { const home = AREA_IDS.find((each) => area(each).prey.includes(id) || area(each).boss === id); return home === undefined ? null : capital(area(home).name); };
const SORTS = 'Press a heading to sort, again to turn it round, and a third time to put it back.';

const MARKED = 'A mark shows where the strong player is off target by more than the ±, or over the limit.';
// One table for each player, one under the other.
const stamps = (tables: Both<Dated & { readonly rows: readonly Rate[] }>, history: History): string[] =>
  PLAYERS.flatMap((player) => { const measured = tables[player]; return measured === undefined ? [] : [sub(PLAYER_NAMES[player]), stamp(measured, runsEach(measured.rows), history)]; });
// The stripe beside a row: only what is held against a target can earn one.
const toneOf = ({ strong }: Both<Rate>, tables: Both<Dated>, band: Band | undefined, limit: number, history: History): ReturnType<typeof worstOf> =>
  worstOf(strong !== undefined && isJudged('strong', tables.strong, history) ? [judge(strong, band, limit)] : []);

const animalRow = (id: SpeciesId, { animals: tables, targets, limit, trial }: Results, history: History): Row => {
  const beast = born(purebred(id));
  const { name, details } = abilityOf(species(id).special);
  const [kind, home, rates, tried] = [kindOf(id), homeOf(id), rateOf(id, tables), trial?.animals.find((row) => row.id === id)];
  const band = targets[kind]?.each;
  const coming = changesOf(id, statsOf(beast), tried);
  const about = [...(kind === 'extinct' ? ['extinct'] : []), ...(coming.length === 0 ? [] : ['changes'])].join(', ');
  return {
    id: `animal-${id}`, kind: KIND_WORDS[kind], group: home ?? 'Farm', tone: toneOf(rates, tables, band, limit, history),
    cells: [illustrated(animalImage(id), named(nameOf(id), about, home ?? 'Farm')), said(capital(name)), ...wonCells(rates, tables, band, limit, history), ...(trial === undefined ? [] : [trialCell(tried, trial, band, limit)]), ...STATS.map((stat) => counted(statOf(beast, stat))), counted(pointsOf(beast))],
    more: [detail(`${capital(name)}.`, sentence(details)), ...coming],
  };
};
export const animals = (results: Results, history: History): Block => {
  const { animals: tables, trial, targets, limit } = results;
  const judged = judgedRows(tables.strong, history);
  const off = EVERYONE.reduce((sum, id) => sum + offIn(judged.filter((row) => row.id === id), targets[kindOf(id)]?.each, limit), 0);
  return {
    id: 'animals', title: 'Animals', gist: `${EVERYONE.length} · ${endsOfBest(EVERYONE.map((id) => ({ id, name: nameOf(id) })), tables)}`, flags: [...(off === 0 ? [] : [pill(`${off} off target`, 'warn')]), ...stale(tables, history)], parts: [
      `<p class="chips" role="group" aria-label="Show">${['All', ...Object.values(KIND_WORDS)].map((kind, i) => `<button type="button" data-show="${kind}" aria-pressed="${i === 0}">${kind}</button>`).join('')}</p>`,
      `<p class="key">Press a name for what its ability does. ${SORTS} ${MARKED}</p>`,
      table('Animals', [{ title: 'Animal' }, { title: 'Ability' }, ...WON, ...(trial === undefined ? [] : [TRIAL_COLUMN]), ...STATS.map((stat) => ({ title: capital(stat), number: true })), { title: 'Points', number: true }], EVERYONE.map((id) => animalRow(id, results, history)), true),
      ...stamps(tables, history), ...(trial === undefined ? [] : [sub(SOON), stamp(trial, runsEach(trial.animals), history)]),
    ],
  };
};

type Grown = Results['mutations']['rows'][number];
// view: what balance made of the numbers, or null once those are old.
const mutationRow = (id: MutationId, { duel, boss, change }: Pick<Grown, 'duel' | 'boss' | 'change'>, view: string | null, most: number): Row => {
  const { name, part } = mutation(id);
  const coming = change === undefined ? [] : [detail('Coming:', text(change))];
  return {
    id: `mutation-${id}`, group: capital(part), cells: [named(capital(name), change === undefined ? '' : 'change coming', capital(part)), ...strength(duel, boss, most)],
    more: [detail('Does:', sentence(mutationWords(id))), ...(view === null ? [] : [detail('Balance’s view:', text(view))]), ...coming],
  };
};
export const mutations = ({ mutations: measured }: Results, history: History): Block => {
  const found = (id: MutationId): Grown | undefined => measured.rows.find((each) => each.id === id);
  const ids = SLOTS.flatMap((slot) => MUTATION_IDS.filter((id) => mutation(id).part === slot));
  const rates = ids.map((id) => ({ name: mutation(id).name, row: found(id) }));
  return {
    id: 'mutations', title: 'Mutations', gist: `${MUTATION_IDS.length} · ${ends(rates.map(({ name, row }) => ({ name, value: row === undefined || row.duel === null || row.boss === null ? null : row.duel + row.boss, words: '' })))}`, flags: stale(alone(measured), history), parts: [
      `<p>One for each place, so six at most. They cost ${RULES.mutate.join(', ')} DNA, one after the other. The numbers are extra wins out of 100 fights. Played by the ${text(measured.player)} player.</p>`,
      `<p class="key">Press a name for what it does. ${SORTS}</p>`,
      table('Mutations', [{ title: 'Mutation' }, { title: 'In a duel', number: true }, { title: 'Against a boss', number: true }], ids.map((id) => mutationRow(id, found(id) ?? { duel: null, boss: null }, history.isOld(measured.commit) ? null : found(id)?.view ?? 'not measured', mostOf(measured.rows))), true),
      stamp(measured, fights(measured), history),
    ],
  };
};

export const statuses = (): Block => ({
  id: 'statuses', title: 'Statuses', gist: `${STATUSES.length} · ${STATUSES.map((status) => STATUS_WORDS[status][0]).join(', ')}`, parts: [
    table('Statuses', [{ title: 'Status' }, { title: 'Charge needed', number: true }, { title: 'Lasts' }], STATUSES.map((status) => {
      const [name, does] = STATUS_WORDS[status];
      const needed = status === 'rage' ? RULES.specialCharge : RULES.ripe[status]; // rage only comes with a special, whenever that can be used
      return { id: `status-${status}`, cells: [said(capital(name)), counted(needed), said(lastsWords(status))], more: [detail('Does:', text(does)), detail('Comes from:', text(causesOf(status, EVERYONE).join(', ')))] };
    })),
  ],
});

const recipe = ({ head, body, legs, tail }: Genome): string =>
  Object.entries(Object.groupBy(Object.entries({ head, body, legs, tail }), ([, from]) => from)).map(([from, parts]) => `${nameOf(from)}: ${parts.map(([part]) => part).join(', ')}`).join('; ');
const linesInGame = (id: SecretId): Line[] => builds(...secret(id).pair).map((genome) => born(genome)).map(statsOf);
const total = (line: Line): number => STATS.reduce((sum, stat) => sum + line[stat], 0);
export const inGame = (now: readonly Line[], wanted: Line): boolean => now.every((line) => STATS.every((stat) => round(line[stat]) === round(wanted[stat])));
// The line that waits to go into the game, or null once every build in the game has it. Only a table without a commit holds proposals.
const proposed = ({ crosses: tables }: Results, id: SecretId): Line | null => {
  const lines = PLAYERS.map((player) => tables[player]).find((each) => each !== undefined && each.commit === undefined);
  const wanted = lines?.rows.find((row) => row.id === id)?.stats;
  return wanted === undefined || inGame(linesInGame(id), wanted) ? null : wanted;
};
const spread = (lines: readonly Line[], of: (line: Line) => number): Cell => { const values = lines.map(of); return { html: between(values), by: Math.max(...values) }; };
const crossRow = (id: SecretId, results: Results, history: History): Row => {
  const { crosses: tables, targets, limit, trial } = results;
  const { name, ability, pair, perks } = secret(id);
  const [rates, now, coming, band] = [rateOf(id, tables), linesInGame(id), proposed(results, id), targets['specials']?.each];
  const suggested = crossTrial(id, ability, trial, band, limit);
  const shown = coming === null ? now : [coming];
  const soon = PLAYERS.map((player) => tables[player]?.rows.find((row) => row.id === id)?.ability).find((each) => each !== undefined);
  return {
    id: `cross-${id}`, tone: toneOf(rates, tables, band, limit, history),
    cells: [illustrated(crossImage(id), named(capital(name), suggested.about)), ...wonCells(rates, tables, band, limit, history), ...suggested.cells, ...STATS.map((stat) => spread(shown, (line) => line[stat])), spread(shown, total)],
    more: [detail('Made of:', text(pair.map(nameOf).join(' + '))), detail(`${capital(ability)}:`, sentence(perksWords(perks))), ...suggested.more,
      ...(soon === undefined ? [] : [detail(`${SOON}, only its own ability, ${soon.name}:`, sentence([soon.text.replace(/\.$/, '')]))]),
      ...(coming === null ? [] : [detail('In the game now:', text(`${STATS.map((stat) => `${stat} ${between(now.map((each) => each[stat]))}`).join(', ')}; ${between(now.map(total))} points`))])],
  };
};
// The strongest first, by the strong player, or where nobody measured that, by the usual one.
const byWins = (a: Row, b: Row): number => {
  const [mine, theirs] = [a, b].map(({ cells }) => cells.slice(1, 1 + WON.length).map(({ by }) => Math.max(-1, Number(by))));
  return PLAYERS.reduce((found, _, i) => (found === 0 ? (theirs?.[i] ?? 0) - (mine?.[i] ?? 0) : found), 0);
};
// How many are off, for the heading.
const crossMarks = (results: Results, history: History): string[] => {
  const { crosses: tables, targets, limit } = results;
  const [off, high] = [offIn(judgedRows(tables.strong, history), targets['specials']?.each, limit), highOnes(results, history)];
  return [...(off === 0 ? [] : [pill(`${off} off target`, 'warn')]), ...(high === null || high.count === 0 ? [] : [pill(`${high.count} above ${high.over}%`, high.count > high.most ? 'warn' : 'quiet')])];
};
export const crosses = (results: Results, history: History): Block => {
  const { crosses: tables, trial } = results;
  const waiting = SECRET_IDS.some((id) => proposed(results, id) !== null);
  return {
    id: 'crosses', title: 'Special crosses', gist: `${SECRET_IDS.length} · ${endsOfBest(SECRET_IDS.map((id) => ({ id, name: capital(secret(id).name) })), tables)}`,
    flags: [...crossMarks(results, history), ...(waiting ? [pill('Proposed stats', 'quiet')] : []), ...stale(tables, history)], parts: [
      ...(waiting ? [`<p>${pill('Proposed, not in the game yet', 'warn')} The table shows new stats for some special crosses. Press a name for the stats it has in the game now.</p>`] : []),
      '<p>In the lab you make a cross from two animals. You choose which of them gives each part, at least one part from each, and you choose one of their two abilities. A special cross always has the same stats and its own ability, whatever parts you choose.</p>',
      `<details><summary>Stats and abilities of a cross</summary><p>${text(`${capital(PARTS.map((part) => `the ${part} gives ${CARRIES[part].join(' and ')}`).join(', '))}. An ability that is a move needs the part that makes it, from the same animal. A cat never passes on its nine lives. An ordinary cross has at most ${RULES.cap} points. If its parts add up to more, its highest stat loses 1 point, again and again, until it has ${RULES.cap}. If some stats are equally high, the first one in the table loses it.`)}</p></details>`,
      `<p class="key">Press a name for its ability and its parents. ${SORTS} ${MARKED}</p>`,
      table('Special crosses', [{ title: 'Cross' }, ...WON, ...(trial?.crosses === undefined ? [] : [TRIAL_COLUMN]), ...STATS.map((stat) => ({ title: capital(stat), number: true })), { title: 'Points', number: true }], SECRET_IDS.map((id) => crossRow(id, results, history)).toSorted(byWins), true),
      ...stamps(tables, history), ...(trial?.crosses === undefined ? [] : [sub(SOON), stamp(trial, runsEach(trial.crosses), history)]),
    ],
  };
};

const bossRow = (id: AreaId): Row => {
  const partners = bossesOf(id).map((some) => some[0]).flatMap((genome) => (genome === undefined ? [] : Object.values(genome).filter((from) => from !== area(id).boss).slice(0, 1)));
  return {
    id: `boss-${id}`, cells: [named(capital(area(id).mutated)), said(nameOf(area(id).boss)), counted(bossesOf(id).flat().length)],
    more: [detail('Crossed with one of:', text(partners.map(nameOf).join(', '))), detail('If it is the very last boss:', text(recipe(lastBossOf(id))))],
  };
};
const LAST = RULES.mutants[5] + 1;
export const roundTwo = (): Block => ({
  id: 'round-two', title: 'Round two', gist: `crosses with ${RULES.mutants[0]} to ${RULES.mutants[5]} mutations, the last boss has ${LAST}`, parts: [
    facts([
      ['Each area', 'its six animals pair off into three crosses, then the boss'],
      ['A special cross', `in every run one of the animals in the first or the second area is a special cross, and with a chance of ${share(RULES.rare)} there is another in the third or the fourth. It thinks as well as a mutant boss, and its mutations suit its build. It is a cross of two animals of that area, or any if the area has no such pair, but never one of these, which are only found in the lab: ${SECRET_IDS.filter(isShy).map((id) => secret(id).name).join(', ')}. No other animal there is a special cross`],
      ['A boss', `the body and the signature move of the area’s extinct animal, crossed with one of the area’s animals; ${RULES.crossed.points} to ${RULES.cap} points, only the best crosses, from at least ${RULES.crossed.partners} different animals in each area; never a special cross; new every run`],
      ['Its mutations', 'they suit its build: a strong attacker may get saw teeth with bloodhound, a fast one spring tendons with club tail, a tough one plates with venom fangs'],
      ['The very last boss', 'a special cross, a different one for each area. Its area is drawn by chance and stays shut until the other five are beaten'],
      ['Last stand', `a last stand survives one deadly blow. Once in each run, after all six areas have mutated, you can buy it back for ${RULES.rally.cost} DNA if it is used up`],
      ['Healing at home', `the first heal costs ${RULES.heal.cost} DNA and each one after it ${RULES.heal.more} more, until you beat a boss`],
      ['Leaving an area', 'the boss stays the same until you beat it, and an enemy you fled from waits where it was, both at full health; the other animals are new'],
    ]),
    sub('Mutations in each area'),
    table('Mutations in each area', [{ title: '' }, ...RULES.mutants.map((_, i) => ({ title: `Area ${i + 1}`, number: true })), { title: 'Last boss', number: true }],
      [{ id: 'mutants', cells: [{ html: 'Each animal' }, ...RULES.mutants.map((count) => counted(count)), counted(LAST)] }]),
    sub('Bosses'),
    table('Bosses', [{ title: 'Area' }, { title: 'Body' }, { title: 'Possible bosses', number: true }], AREA_IDS.map(bossRow)),
  ],
});
