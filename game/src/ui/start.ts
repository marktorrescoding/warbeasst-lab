import { ACHIEVEMENT_IDS } from '../rules/achievements.ts';
import { born, purebred, titleOf } from '../rules/creature.ts';
import type { Game } from '../rules/game.ts';
import { PARTS } from '../rules/moves.ts';
import { species, STARTERS } from '../rules/species.ts';
import type { SpeciesId } from '../rules/species.ts';
import { abilityOf, bornWith } from './ability.ts';
import type { Beast } from './beast.ts';
import { chartAt } from './chart.ts';
import { homeName, homeOf, originOf } from './home.ts';
import { howtoCard } from './howto.ts';
import { CROSSING, KEY } from './news.ts';
import { act, cards, chip, resting, SIDE } from './page.ts';
import type { At, CardText, Choice, Page, Showing } from './page.ts';
import { starsOf } from './stars.ts';
import type { Starred } from './stars.ts';
import type { Widget } from './widgets.ts';

// Where a life begins: you pick an animal and see what it can do. Two are joined in the lab, which opens from its button here.
// A few animals at a time, opening where the chosen one is. The arrows on both sides go round and round.
const LEAF = 8;
const animalChips = (unlocked: readonly SpeciesId[], { parents: [picked], leaf }: Choice, stars: readonly Starred[] = []): Widget[] => {
  const ids = [...unlocked.filter((id) => !STARTERS.includes(id)), ...STARTERS]; // what you beat comes first
  const page = leaf ?? Math.max(0, Math.floor(ids.indexOf(picked) / LEAF));
  const pages = Math.ceil(ids.length / LEAF);
  const turn = (x: number, title: '<' | '>', by: number): Widget =>
    chip([x, 18, 16, 44], { title, label: `${by < 0 ? 'previous' : 'next'} animals`, press: { kind: 'leaf', page: (page + by + pages) % pages } });
  const [from, pitch] = pages > 1 ? [127, 82] : [110, 91]; // the arrows need room
  return [
    ...(pages > 1 ? [turn(108, '<', -1)] : []),
    ...ids.slice(page * LEAF, (page + 1) * LEAF).map((id, i) =>
      chip([from + (i % 4) * pitch, 18 + Math.floor(i / 4) * 24, pitch - 2, 20], { title: species(id).name, on: id === picked, hint: bornWith(id), press: { kind: 'parent', id }, origin: originOf(id), stars: starsOf(stars, id) })),
    ...(pages > 1 ? [turn(458, '>', 1)] : []),
  ];
};

const startCards = ({ mixing, found }: Game, picked: SpeciesId): CardText[] => [
  { icon: 'paw', cover: 'begin', title: 'begin', press: act({ do: 'born', genome: purebred(picked) }), hint: picked === 'cat' ? 'nine lives' : 'one life' },
  mixing
    ? { icon: 'helix', cover: 'union', title: CROSSING, press: { kind: 'lab', open: true }, hint: 'go to the lab and make one animal out of two' }
    : { icon: 'lock', cover: 'union', title: CROSSING, press: null, hint: KEY },
  { icon: 'trophy', cover: 'brags', title: 'brags', note: String(found.length), hint: `${found.length} of ${ACHIEVEMENT_IDS.length} achievements`, press: { kind: 'brag', page: 1 } },
  { icon: 'bone', cover: 'record', title: 'record', hint: 'your best run, and what kills you', press: { kind: 'desk', to: 'record' } },
  { ...howtoCard, cover: 'howto' },
];
// The animal under the pointer is shown too, but dimmed: only a click picks it.
const GHOST = { colour: [22, 14, 40], amount: 0.5 } as const;
export const startPage = (game: Game, lab: At<'lab'>, choice: Choice, showing: Showing): Page => {
  const [picked] = choice.parents;
  const shown = showing.over?.kind === 'parent' ? showing.over.id : picked;
  const creature = born(purebred(shown));
  const scene = homeOf(game, choice);
  const place = homeName(scene);
  const words = abilityOf(creature, game.found);
  const { zoom, beasts } = resting({ creature }, SIDE, showing);
  const shade = shown === picked ? null : GHOST;
  return {
    place, step: 0, scene, zoom, beasts: beasts.map((beast): Beast => Object.assign(beast, { shade })), alt: `${place}, ${titleOf(creature)}, ${words}`,
    widgets: [
      ...cards([...startCards(game, picked), ...showing.also ?? []]),
      ...animalChips(lab.parents, choice, showing.stars),
      ...chartAt(198, 170, { creature }),
      { kind: 'words', x: 292, y: 68, words: `${species(shown).name}${shown === picked ? '' : '? Not picked yet'}` },
      { kind: 'words', x: 292, y: 228, words: [showing.caption, showing.notice ?? ''].find((each) => each !== '') ?? words },
      ...PARTS.map((part, i) => chip([110 + i * 91, 246, 89, 22], { title: part, note: species(shown).name, press: null })),
    ],
  };
};
