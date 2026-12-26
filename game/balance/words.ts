import { RULES } from '../src/rules/balance.ts';
import { complete, mutation, MUTATION_IDS } from '../src/rules/moves.ts';
import type { Move, MoveId, MutationId, Perks, Special, Status } from '../src/rules/moves.ts';
import { secret, SECRET_IDS } from '../src/rules/secrets.ts';
import { species, STATS } from '../src/rules/species.ts';
import type { SpeciesId, Stat } from '../src/rules/species.ts';

// What each rule does, in plain words around its live number. A new ability has no words yet, and `npm run check` says so.
// The second set of numbers: the version in which the next changes are tested.
export const SOON = 'With the changes being tested';
export const NOT_YET = 'not in the game yet';
export const round = (value: number): string => String(Math.round(value * 10) / 10);
export const share = (value: number): string => `${round(value * 100)}%`;
const points = (value: number): string => `${round(value * 100)} points`;
export const times = (value: number): string => (value === 2 ? 'twice' : `${round(value)} times`);
const signed = (value: number): string => `${value < 0 ? '−' : '+'}${round(Math.abs(value))}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const dayOf = (iso: string): string => { // "2026-12-22 14:14" becomes "22 Dec 2026, 14:14"
  const [day = '', time] = iso.split(' ');
  const [year = '', month, date] = day.split('-');
  return `${Number(date)} ${MONTHS[Number(month) - 1] ?? '?'} ${year}${time === undefined ? '' : `, ${time}`}`;
};
export const capital = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);

export const MOVE_NAMES: Readonly<Record<MoveId, string>> = { bite: 'bite', leg: 'leg attack', body: 'body attack', call: 'call', special: 'special', guard: 'guard' };
const PASSIVE: Readonly<Record<Status, string>> = { bleed: 'made to bleed', poison: 'poisoned', stun: 'stunned', blind: 'blinded', fear: 'scared', rage: 'enraged' };
const DOES: Readonly<Record<Status, string>> = { bleed: 'causes bleeding', poison: 'poisons', stun: 'stuns', blind: 'blinds', fear: 'scares', rage: 'enrages' };

// How often bosses show a false stance: the first ones, the mutant ones and the very last one.
const FEINTS = (['boss', 'mutant', 'last'] as const).map((kind) => RULES.wits[RULES.skill[kind]]?.feint ?? 0);
const feints = (): string => { const [low, high] = [share(Math.min(...FEINTS)), share(Math.max(...FEINTS))]; return low === high ? low : `${low} to ${high}`; };

type Plain = Exclude<keyof Perks, `slip ${string}` | `no ${string}` | `firm ${string}`>;
const PERKS: Readonly<Record<Plain, (n: number) => string>> = {
  'good boy': (n) => `focus adds ${round(RULES.focusCharge + n)} charge instead of ${RULES.focusCharge} and heals ${share(RULES.praise * n)}, and it is full again every fight`,
  'nine lives': () => `${RULES.lives} lives for the whole run: dying costs one and all its DNA, and sends it home with full health and all parts healed; it has no last stand`,
  bolt: (n) => `${share(RULES.bolt * n)} more damage when it goes first`,
  feast: (n) => `${round(RULES.feast + n)} DNA from a feast instead of ${RULES.feast}`,
  lick: (n) => `licking wounds heals ${share(RULES.lick + n)} instead of ${share(RULES.lick)}`,
  thorns: (n) => `each attack that hits its body costs the attacker ${share(RULES.thorns * n)} health`,
  ambush: (n) => `${share(RULES.ambush * n)} more damage on the first turn`,
  glands: () => `once a fight, below half health, it is enraged: ${share(RULES.rage - 1)} more damage and no guard for ${RULES.lastsFor.rage} turns`,
  hump: (n) => `heals ${share(RULES.hump * n)} at the end of the turn it falls below half health, once a fight`,
  snack: (n) => `heals ${share(RULES.snack * n)} after every fight`,
  outrun: (n) => `enemies hit it ${points(RULES.outrun.step * n)} less often for each point of speed it has over them, up to ${points(RULES.outrun.most * n)}`,
  sore: (n) => `${RULES.sore.below.map((_, i) => share(RULES.sore.step * n * (i + 1))).join(', ')} more damage below ${RULES.sore.below.map(share).join(', ')} health`,
  batter: () => 'body attacks ignore guard',
  shed: () => 'once a fight, a blow that would break a part breaks its antlers instead, and the part stays as it was',
  baffling: () => 'enemies cannot aim at its parts or land a critical hit',
  elusive: (n) => `enemies hit it ${points(RULES.elusive * n)} less often`,
  underdog: (n) => `${share(RULES.underdog * n)} more damage to an enemy with a higher health number`,
  zigzag: (n) => `every dodge ${RULES.zigzag * n >= RULES.full - 1 ? 'fully charges' : `adds ${round(RULES.zigzag * n)} charge to`} all its moves`,
  patient: (n) => `every turn it does not attack makes its next attack ${share(RULES.patience * n)} stronger, up to ${share(RULES.patience * n * RULES.patient)}`,
  quills: (n) => `an attack stopped by its guard costs the attacker ${share(RULES.quills * n)} health`,
  possum: () => `a deadly blow sends it home with ${share(RULES.playDead)} health; once, and once more in round two`,
  unseen: () => 'the enemy loses its first turn',
  'sees through': () => `bosses cannot trick it with a false stance; they trick others ${feints()} of the time`,
  'true aim': () => "attacks aimed at the enemy's head, legs or tail keep all damage",
  'quick study': (n) => `each kill counts ${times(1 + n)}; its moves can reach level ${RULES.kills.length + 2}, at ${RULES.seventh} kills`,
  stinks: () => 'an attack that hits its body blinds the attacker',
  blur: () => 'acts twice on the turn after a dodge',
  undying: (n) => `${round(1 + n)} last stands instead of 1`,
  phantom: () => 'after a dodge, its next attack cannot miss and is a critical hit',
  zen: (n) => `heals ${share(RULES.zen * n)} when it blocks a hit completely`,
  tireless: () => `after it guards, its guard loses only ${RULES.fortress} charge instead of dropping to 1`,
  'ghost saber': (n) => `every bite causes bleeding, and it takes ${share(RULES.bleed * (1 + RULES.deep * n))} a turn instead of ${share(RULES.bleed)}`,
  'bone eater': (n) => `heals ${share(RULES.boneMeal * n)} for every part it breaks`,
  'blood focus': () => `focus fills the charge and enrages it, but works on attacks only and costs ${share(RULES.blood)} health`,
  reaper: (n) => `at full charge its attacks cannot miss, go through guards and do ${share(RULES.reaper * n)} more damage`,
  evergreen: () => `every third turn, hurt parts grow back to ${share(RULES.regrow)} and it heals ${share(RULES.sap)}`,
  unstoppable: (n) => `a broken part never stops a move, and still works at ${share(RULES.broken + (1 - RULES.broken) * RULES.regrow * n)}; others at ${share(RULES.broken)}`,
  'devil horns': () => `the enemy starts every fight scared for ${RULES.horned} turn`,
  'big ego': (n) => `${share(RULES.ego * n)} more damage while above ${share(RULES.humbled)} health`,
  headbanger: () => `the first hit it blocks each fight loads a blow that stuns, at ${share(RULES.ring)} of the damage`,
  'high horse': (n) => `leg attacks do ${share(RULES.stilts * n)} more damage; its head cannot break until its legs do`,
  loudmouth: (n) => `its calls are ${times(1 + n)} as strong`,
  'nine tails': (n) => `a clean hit steals ${round(n)} charge from the most charged enemy move for its own least charged one`,
  hogzilla: (n) => `${signed(RULES.hog * n)} health from one feast, ${signed(RULES.hog * n)} attack from the next, and so on`,
  finds: () => 'can aim at a zebra, and a darting hare does not fool it',
  trail: () => 'always hits a bleeding enemy',
  lucky: (n) => `${points(RULES.insight * n)} more chance of a critical hit`,
  'rude awakening': () => `once a fight, at half health, every move fills up, and its next attack cannot miss and does ${share(RULES.rude - 1)} more damage`,
  stampede: (n) => `${share(RULES.herd * n)} more damage for each attack in a row before this one`,
};
const isPlain = (name: string): name is Plain => name in PERKS;
const isStatus = (name: string): name is Status => name in PASSIVE;
const isMove = (name: string): name is MoveId => name in MOVE_NAMES;
const perkWords = (name: string, n: number): string => {
  if (isPlain(name)) return PERKS[name](n);
  const [kind = '', what = ''] = name.split(' ');
  if (isMove(what)) return `${MOVE_NAMES[what]}s hit it ${share(RULES.slip * n)} less often`;
  if (kind === 'no' && isStatus(what)) return `cannot be ${PASSIVE[what]}`;
  if (kind === 'firm') return `its ${what} never break${what === 'legs' ? '' : 's'}`;
  throw new Error(`no words for "${name}"`);
};
export const perksWords = (perks: Perks): string[] => Object.entries(perks).map(([name, n]) => perkWords(name, n));

type Shifts = Readonly<Partial<Record<Stat, number>>>;
const shiftWords = (shifts: Shifts): string[] => STATS.flatMap((stat) => { const by = shifts[stat]; return by === undefined ? [] : [`${signed(by)} ${stat}`]; });
const inflictWords = (status: Status, ripe: number): string => `${DOES[status]} from ${ripe} charge`;

// A special move, knob by knob.
const HASTE: Readonly<Record<number, string>> = { 2: 'goes first, like a guard', 1: 'goes first', [-1]: 'goes last' };
const STANCE = { open: '', covered: 'guards at the same time', rolled: 'guards at the same time, but earns no focus and no charge that turn', hidden: `then cannot be hit that turn; hiding again at once works ${share(RULES.tired)} as well` } as const;
// What a move does besides damage.
const extras = (given: Omit<Move, 'name' | 'power' | 'part'>): string[] => {
  const move = complete({ name: '', power: 0, part: 'body', ...given });
  const knobs: readonly (readonly [number, string])[] = [
    [move.sure, 'ignores dodge: always hits'],
    [move.raw, `ignores ${share(move.raw)} of defense`],
    [move.maim, `breaks parts ${share(move.maim)} faster`],
    [move.opening, `up to ${share(move.opening)} more damage on a hurt part`],
    [move.healthy, `up to ${share(move.healthy)} more damage while healthy`],
    [move.finish, `up to ${share(move.finish)} more damage on a weak enemy`],
    [move.easy, `${share(move.easy)} more damage on an enemy below half health`],
    [move.once, 'works once per fight'],
    [move.breach, 'goes through guards'],
    [move.wide, 'always hits the body'],
    [move.feeds, `heals it by ${share(move.feeds)} of the damage`],
    [move.drain, `takes ${move.drain} charge from every enemy move`],
  ];
  return [
    ...knobs.flatMap(([n, words]) => (n === 0 ? [] : [words])),
    move.splash === undefined ? '' : `also hurts the ${move.splash}`,
    ...shiftWords(move.sap).map((words) => `enemy ${words}`), ...shiftWords(move.lift),
    move.inflict === undefined ? '' : `${inflictWords(move.inflict, move.ripe ?? RULES.ripe[move.inflict])}${move.swift > 0 ? ', if it goes first' : ''}`,
    move.self === undefined ? '' : `then it is ${PASSIVE[move.self]}`,
  ].filter((words) => words !== '');
};
const moveWords = (given: Move): string[] => {
  const { power, haste, once, stance } = complete(given);
  return [
    power > 0 ? `power ${round(power * 100)}` : 'does no damage', HASTE[haste] ?? '', once > 0 && stance === 'hidden' ? 'then cannot be hit that turn' : STANCE[stance],
    ...extras(given), ...(given.peak?.power === undefined ? [] : [`at full charge power ${round(given.peak.power * 100)}`]), ...extras(given.peak ?? {}).map((words) => `at full charge ${words}`),
  ].filter((words) => words !== '');
};
export const abilityOf = (special: Special): { readonly name: string; readonly details: string[] } =>
  (special.kind === 'move' ? { name: special.move.name, details: moveWords(special.move) } : { name: special.name, details: perksWords(special.perks) });

export const mutationWords = (id: MutationId): string[] => {
  const { inflict = {}, ripe, perks = {}, stats = {} } = mutation(id);
  const ills = Object.entries(inflict).map(([move, status]) => `${isMove(move) ? MOVE_NAMES[move] : move} ${inflictWords(status, ripe ?? RULES.ripe[status])}`);
  return [...ills, ...shiftWords(stats), ...perksWords(perks)];
};

// Every status: what it does, and who can cause it.
export const STATUS_WORDS: Readonly<Record<Status, readonly [name: string, does: string]>> = {
  bleed: ['bleeding', `loses ${share(RULES.bleed)} health at the end of each turn`],
  poison: ['poison', `loses ${share(RULES.poison)} health at the end of each turn`],
  stun: ['stun', 'loses its next turn, but keeps the charge'],
  blind: ['blindness', 'hits half as often, only at the body, and never critically'],
  fear: ['fear', 'every move loses 1 charge a turn instead of gaining 1'],
  rage: ['rage', `does ${share(RULES.rage - 1)} more damage, but cannot guard`],
};
export const lastsWords = (status: Status): string => {
  if (status === 'poison') return 'the whole fight';
  return RULES.lastsFor[status] === 1 ? '1 turn' : `${RULES.lastsFor[status]} turns`;
};
// Abilities that cause a status without a move that says so.
const BY_ABILITY: Readonly<Record<Status, readonly (keyof Perks)[]>> = { bleed: ['ghost saber'], poison: [], stun: ['unseen', 'headbanger'], blind: ['stinks'], fear: ['devil horns'], rage: ['glands', 'blood focus'] };
const hasAny = (perks: Perks, wanted: readonly (keyof Perks)[]): boolean => wanted.some((name) => perks[name] !== undefined);
const early = (name: string, ripe: number | undefined): string => `${name}${ripe === undefined ? '' : ` (from ${ripe})`}`;
export const causesOf = (status: Status, everyone: readonly SpeciesId[]): string[] => {
  const abilities = BY_ABILITY[status];
  return [
    ...everyone.map((id) => species(id).special).flatMap((special) => {
      if (special.kind === 'trait') return hasAny(special.perks, abilities) ? [special.name] : [];
      const { name, inflict, self, ripe } = special.move;
      return inflict === status || self === status ? [early(name, ripe)] : [];
    }),
    ...MUTATION_IDS.map(mutation).flatMap(({ name, inflict = {}, perks = {}, ripe }) => (Object.values(inflict).includes(status) || hasAny(perks, abilities) ? [early(name, ripe)] : [])),
    ...SECRET_IDS.map(secret).flatMap(({ name, perks }) => (hasAny(perks, abilities) ? [name] : [])),
  ];
};
