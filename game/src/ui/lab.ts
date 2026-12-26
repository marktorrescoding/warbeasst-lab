import type { PodSide as Give } from '../places/lab.ts';
import { born, purebred, titleOf } from '../rules/creature.ts';
import type { Creature, Genome } from '../rules/creature.ts';
import { CARRIES, lineOf } from '../rules/crossing.ts';
import type { Game } from '../rules/game.ts';
import { PARTS } from '../rules/moves.ts';
import type { Part } from '../rules/moves.ts';
import { secret } from '../rules/secrets.ts';
import { AREA_IDS, species, STARTERS, STATS } from '../rules/species.ts';
import type { SpeciesId, Stat } from '../rules/species.ts';
import { abilityWords } from './facts.ts';
import { counted } from './points.ts';
import { crossIn, pickedFor } from './cross.ts';
import type { Picked } from './cross.ts';
import { hexagonAt } from './hexagon.ts';
import { homeOf, originOf } from './home.ts';
import { CROSSING, KEY } from './news.ts';
import { chip, picking } from './page.ts';
import type { At, Choice, Page, Showing } from './page.ts';
import { spoken } from './pen.ts';
import { drainedAt } from './making.ts';
import { scaleOf } from './pods.ts';
import { starsOf } from './stars.ts';
import type { Herd, Widget } from './widgets.ts';

// Behind its button on the start page: a pod for each parent, the cross between them, the numbers of all three, who gives which part and which ability.
const SIDES: readonly Give[] = [0, 1];
const MADE = 16; // steps until two animals have become one
const PODS = [[8, 30, 117, 104], [356, 30, 117, 104]] as const;
const SIGNS = [[16, 137, 100, 15], [364, 137, 100, 15]] as const;
const GO = [186, 139, 108, 18] as const;
const DARK = `this pod does not work yet: ${KEY}`;
const TAKEN = 'already in the other pod';
// What you are, or were when you died: it stands ready for the next life.
const latest = ({ scene, grave }: Game): Genome | null => {
  if (scene.at === 'lab') return grave?.genome ?? null;
  return (scene.at === 'fight' ? scene.fight.you : scene.self).creature.genome;
};
export const lastMade = (game: Game): Partial<Picked> => {
  const genome = latest(game);
  return genome === null ? {} : pickedFor(genome);
};
export const brewed = ({ choice, brew }: { readonly choice: Choice; readonly brew: number }, calm: boolean): number => {
  if (!choice.made) return 0;
  return calm ? MADE : brew + 1;
};
type Seen = { readonly cross: ReturnType<typeof crossIn>; readonly creature: Creature; readonly unseen: boolean; readonly brew: number | null } & ReturnType<typeof lineOf>; // brew: how far the making is
const isPair = ({ parents: [first, second] }: Pick<Choice, 'parents'>): boolean => first !== second;
type Lab = { readonly game: Game; readonly lab: At<'lab'>; readonly choice: Choice; readonly showing: Showing };

const seen = ({ game, choice, showing }: Lab): Seen => {
  const cross = crossIn(choice);
  const brew = choice.made ? showing.brew ?? MADE : null;
  const isKnown = cross.hidden === null || game.found.includes(cross.hidden) || (brew ?? 0) >= MADE;
  return { ...lineOf(cross.genome), cross, creature: born(cross.genome), unseen: cross.paired && !isKnown, brew };
};

// ---------- the pods ----------
const signFor = (id: SpeciesId | null, power: boolean): string => {
  if (id !== null) return species(id).name;
  return power ? 'add an animal' : KEY;
};
// The name in the foot of a pod, and what a screen reader says about the pod and about that name.
const namesFor = (side: Give, id: SpeciesId | null, power: boolean): { readonly title: string; readonly pod: string; readonly sign: string } => {
  const [title, pod] = [signFor(id, power), side === 0 ? 'left pod' : 'right pod'];
  if (!power) return { title, pod: `${pod}, no power`, sign: title };
  return { title, pod: `${pod}, ${title}`, sign: `${title}, ${id === null ? 'the pod is empty' : 'choose another animal'}` };
};
const podsOf = ({ game, choice, showing: { tick, over } }: Lab, { cross, brew }: Seen): Widget[] => {
  const tried = over?.kind === 'parent' && choice.pod !== null ? picking(choice, over.id) : choice; // under the pointer: shown, but only a click picks it
  const both = isPair(tried);
  const scale = scaleOf(both ? tried.parents : [tried.parents[0]]);
  const mix = cross.paired && tried === choice ? choice.mix : null;
  return SIDES.flatMap((side): Widget[] => {
    const id = side === 1 && !both ? null : tried.parents[side];
    const open = choice.pod === side;
    const power = side === 0 || game.mixing;
    const names = namesFor(side, id, power);
    const shared = { id, power, press: power ? { kind: 'pod', side: open ? null : side } as const : null, hint: power ? '' : DARK, on: open } as const;
    return [
      { kind: 'pod', side, ...shared, box: PODS[side], label: names.pod, sure: tried.parents[side] === choice.parents[side], open, drained: choice.pod === null ? drainedAt(brew) : 0, mix, tick, scale },
      { kind: 'sign', ...shared, box: SIGNS[side], label: names.sign, title: names.title },
    ];
  });
};

// ---------- the animals to choose from ----------
const [ACROSS, DOWN, WIDE, HIGH] = [5, 3, 91, 24];
const MANY = ACROSS * DOWN;
const TOP = 155;
const homesIn = (ids: readonly SpeciesId[]): Herd[] => (['farm', ...AREA_IDS] as const).filter((home) => ids.some((id) => originOf(id).home === home));
const herdChips = (ids: readonly SpeciesId[], { herd }: Choice): Widget[] => {
  const homes = ['all' as const, ...homesIn(ids)];
  const pitch = 464 / homes.length;
  return homes.map((home, i) => chip([8 + i * pitch, TOP, pitch - 2, 20], { title: home, on: herd === home, press: { kind: 'herd', from: home }, ...(home === 'all' ? {} : { origin: { home, extinct: false } }) }));
};
// The animal in the other pod, and where the list opens: at the one in this pod.
const placesFor = (choice: Choice, side: Give, shown: readonly SpeciesId[]): { readonly other: SpeciesId | null; readonly here: number } => {
  const isEmpty = side === 1 && !isPair(choice);
  const other = isEmpty || isPair(choice) ? choice.parents[side === 0 ? 1 : 0] : null;
  return { other, here: isEmpty ? 0 : Math.max(0, shown.indexOf(choice.parents[side])) };
};
const listOf = ({ lab, choice, showing }: Lab, side: Give): Widget[] => {
  const ids = [...lab.parents.filter((id) => !STARTERS.includes(id)), ...STARTERS]; // what you beat comes first
  const shown = ids.filter((id) => choice.herd === 'all' || originOf(id).home === choice.herd);
  const { other, here } = placesFor(choice, side, shown);
  const pages = Math.ceil(shown.length / MANY);
  const page = Math.min(pages - 1, choice.leaf ?? Math.floor(here / MANY));
  const turn = (x: number, title: '<' | '>', by: number): Widget =>
    chip([x, TOP + 4 * HIGH, 62, 19], { title, kin: by < 0 ? 'leaf back' : 'leaf on', label: by < 0 ? 'previous animals' : 'next animals', press: { kind: 'leaf', page: (page + by + pages) % pages } });
  return [
    { kind: 'board', box: [0, TOP - 2, 480, 117] },
    ...(ids.length > MANY ? herdChips(ids, choice) : []),
    ...shown.slice(page * MANY, (page + 1) * MANY).map((id, i) => chip([8 + (i % ACROSS) * (WIDE + 2.25), TOP + HIGH + Math.floor(i / ACROSS) * HIGH, WIDE, 20], {
      title: species(id).name, on: choice.parents[side] === id && id !== other, hint: id === other ? TAKEN : '', press: id === other ? null : { kind: 'parent', id }, origin: Object.assign(originOf(id), { face: id }), stars: starsOf(showing.stars ?? [], id),
    })),
    chip([8, TOP + 4 * HIGH, 62, 19], { title: 'done', kin: 'done', label: 'close', press: { kind: 'pod', side: null } }),
    ...(side === 1 && isPair(choice) ? [chip([74, TOP + 4 * HIGH, 90, 19], { title: 'empty the pod', press: { kind: 'alone' } })] : []),
    ...(pages > 1 ? [turn(346, '<', -1), turn(410, '>', 1)] : []),
    { kind: 'words', x: 255, y: 253, words: showing.caption === TAKEN ? TAKEN : '' }, // there is no room for longer ones
  ];
};

// ---------- who gives what ----------
const told = (stat: Stat, value: number, lost = 0): string => `${stat} ${value}${lost > 0 ? `, ${lost} lost` : ''}`;
const shareOf = ({ choice }: Lab, { cross }: Seen, part: Part, [side, y]: readonly [Give, number]): Widget => {
  const id = choice.parents[side];
  const { line } = lineOf(purebred(id));
  const brings = cross.hidden === null ? CARRIES[part].map((stat) => told(stat, line[stat])).join(' and ') : ''; // a special cross has numbers of its own
  return { kind: 'part', part, side, id, box: [side === 0 ? 127 : 303, y, 50, 16], on: choice.mix[part] === side, label: `${part} of the ${species(id).name}${brings === '' ? '' : `: ${brings}`}`, hint: brings, press: { kind: 'give', part, side } };
};
// Under each pod the numbers of the animal in it, and between them those of the cross.
const MIDDLE = 192.5;
const hexagonsOf = ({ choice }: Lab, { cross, creature, unseen, lost }: Seen): Widget[] => {
  const [first, second] = choice.parents.map((id) => ({ creature: born(purebred(id)), unseen: false, lost: {} }));
  return [
    ...(first === undefined ? [] : hexagonAt(65, MIDDLE, first)),
    ...(cross.paired && second !== undefined ? [...hexagonAt(240, MIDDLE, { creature, unseen, lost }), ...hexagonAt(415, MIDDLE, second)] : []),
  ];
};
const sharesOf = (all: Lab, now: Seen): Widget[] => (now.cross.paired ? PARTS.flatMap((part, i) => SIDES.map((side) => shareOf(all, now, part, [side, 159 + i * 17]))) : []);
const GIFTS = [[6, 228, 188, 26], [286, 228, 188, 26]] as const;
const ALL = [6, 228, 468, 26] as const; // where there is only one, it has room for every word
const LONG = 65; // letters that fit into half of it
const giftWords = (id: SpeciesId): { readonly name: string; readonly text: string } => {
  const { special } = species(id);
  return { name: special.kind === 'move' ? special.move.name : special.name, text: abilityWords(born(purebred(id))) };
};
const giftOf = ({ choice }: Lab, { cross }: Seen, side: Give): Widget => {
  const id = choice.parents[side];
  const offer = cross.offers[side];
  const { name, text } = giftWords(id);
  const shared = { kind: 'gift', side, box: GIFTS[side], name } as const;
  const label = `ability of the ${species(id).name}: ${name}`;
  if (offer.usable) return { ...shared, text, lacks: false, on: cross.gift === side, label: `${label}, ${text}`, hint: text.length > LONG ? text : '', press: { kind: 'gift', side } };
  const why = offer.needs === null ? `only a pure ${species(id).name} has it` : `needs the ${species(id).name}'s ${offer.needs}`;
  return { ...shared, text: why, lacks: true, on: false, label: `${label}, ${why}`, hint: '', press: null };
};
const giftsOf = (all: Lab, now: Seen): Widget[] => {
  const { cross: { paired, hidden }, unseen } = now;
  if (paired && hidden === null) return [giftOf(all, now, 0), { kind: 'between', box: [197, 229, 86, 24], choose: true }, giftOf(all, now, 1)];
  const { ability, text } = hidden === null ? { ability: '', text: '' } : secret(hidden);
  const own = paired ? { name: ability, text } : giftWords(all.choice.parents[0]);
  const words = unseen ? { name: '???', text: 'an ability of its own' } : own;
  return [{ kind: 'gift', side: null, box: ALL, ...words, lacks: false, on: false, label: unseen ? 'ability: one of its own, not known yet' : `ability: ${words.name}, ${words.text}`, hint: '', press: null }];
};

// ---------- the cross, and beginning as it ----------
const goOf = ({ cross, creature: { genome }, brew }: Seen): Widget => {
  if (cross.paired && brew === null) return chip(GO, { cover: 'union', title: CROSSING, hint: cross.trouble, press: cross.trouble === '' ? { kind: 'unite' } : null });
  return chip(GO, { cover: 'begin', title: 'begin', hint: cross.genome.special === 'cat' ? 'nine lives' : 'one life', press: brew === null || brew >= MADE ? { kind: 'act', action: { do: 'born', genome } } : null });
};
const wordsFor = ({ choice }: Lab, { cross, creature, unseen, line, lost }: Seen): string => {
  if (cross.trouble !== '') return cross.trouble;
  if (unseen) return '???';
  const [first, second] = choice.parents.map((id) => species(id).name);
  const name = cross.paired && cross.hidden === null ? `${first} + ${second}` : titleOf(creature);
  const [points, over] = [line, lost].map((some) => STATS.reduce((sum, stat) => sum + (some[stat] ?? 0), 0));
  return `${name}, ${points} points${over === 0 ? '' : `, ${over} lost`}`;
};
// The same for a screen reader, with the numbers that stand between the parents. What is lost is gone from them already.
const altFor = ({ cross: { trouble }, unseen, line, lost }: Seen, words: string): string => {
  if (unseen) return `lab, ${trouble === '' ? '' : `${trouble}, `}an animal you have not made yet`;
  return `lab, ${spoken(words)}. ${STATS.map((stat) => told(stat, line[stat], lost[stat])).join(', ')}`;
};
const footOf = ({ game }: Lab): Widget[] => [
  chip([6, 256, 44, 13], { title: 'back', hint: 'to the start page', press: { kind: 'lab', open: false } }),
  chip([52, 256, 62, 13], { title: 'brags', cover: 'brags', label: `brags, ${counted(game.found.length, 'achievement')}`, press: { kind: 'brag', page: 1 } }),
  chip([116, 256, 62, 13], { title: 'record', cover: 'record', hint: 'your best run, and what kills you', press: { kind: 'desk', to: 'record' } }),
  chip([180, 256, 62, 13], { title: 'how to play', cover: 'howto', press: { kind: 'desk', to: 'lab howto' } }),
];
export const labPage = (game: Game, lab: At<'lab'>, choice: Choice, showing: Showing): Page => {
  const all: Lab = { game, lab, choice, showing };
  const now = seen(all);
  const words = wordsFor(all, now);
  return {
    place: 'lab', step: 0, scene: homeOf(game, choice), zoom: 1, beasts: [], alt: altFor(now, words),
    widgets: [
      ...podsOf(all, now),
      { kind: 'cross', creature: now.creature, unseen: now.unseen, brew: now.brew, words, trouble: now.cross.trouble !== '', tick: showing.tick },
      ...(choice.pod === null ? [goOf(now), ...hexagonsOf(all, now), ...sharesOf(all, now), ...giftsOf(all, now), ...footOf(all), { kind: 'words', x: 361, y: 254, words: showing.caption } as const] : listOf(all, choice.pod)),
    ],
  };
};
