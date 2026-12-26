import { achievement, ACHIEVEMENT_IDS } from '../rules/achievements.ts';
import type { AchievementId } from '../rules/achievements.ts';
import { RULES } from '../rules/balance.ts';
import { titleOf } from '../rules/creature.ts';
import { isShut, levelIn, mutationCost, options, roundOf } from '../rules/game.ts';
import type { Action, Game } from '../rules/game.ts';
import { mutation, PARTS } from '../rules/moves.ts';
import { secret, SECRET_IDS } from '../rules/secrets.ts';
import { unique, UNIQUE_IDS } from '../rules/uniques.ts';
import { AREA_IDS, species } from '../rules/species.ts';
import type { AreaId } from '../rules/species.ts';
import { fightPage } from './duel.ts';
import { NOBODY } from './seating.ts';
import { deskPage, NAMELESS } from './desk.ts';
import { labPage } from './lab.ts';
import { startPage } from './start.ts';
import { gainOf, healing, priceOf } from './spoils.ts';
import { standsOf } from '../rules/lives.ts';
import { canRally } from '../rules/shop.ts';
import { act, anOf, asItIs, cards, chip, FIELD_BOX, FIELDWIDE, resting, SIDE, placeName, whereabouts } from './page.ts';
import type { At, CardText, Choice, Page, Showing } from './page.ts';
import { points } from './points.ts';
import { starsOf } from './stars.ts';
import type { Press, Widget } from './widgets.ts';
import { spoken } from './pen.ts';
import { chartAt } from './chart.ts';
import { livesSpots } from './lives.ts';
import { winPage, wonAt } from './win.ts';

// ---------- achievements ----------
// Half the answer, for what is not earned yet.
const halfOf = (id: AchievementId): string => {
  const [pair] = SECRET_IDS.filter((each) => each === id).map((each) => species(secret(each).pair[0]).name);
  const [animal] = UNIQUE_IDS.filter((each) => each === id).flatMap((each) => unique(each).animals).map((each) => species(each).name);
  if (pair !== undefined) return `${pair} + ???`;
  if (id === 'resting') return `something about ${anOf(species('opossum').name)}`;
  return animal === undefined ? '???' : `something about ${anOf(animal)}`;
};

// Every title shows; how to earn it stays half a mystery. The special mutations fill the first page, everything else the second.
const BRAG_ROWS = 24;
const bragPage = ({ found }: Game, page: number, showing: Showing): Page => {
  const pages = Math.ceil(ACHIEVEMENT_IDS.length / BRAG_ROWS);
  return {
    place: 'achievements', step: 0, scene: showing.home ?? 'farm', zoom: 1, beasts: [], alt: `${found.length} of ${ACHIEVEMENT_IDS.length} achievements, page ${page} of ${pages}`,
    widgets: [
      ...cards([
        { icon: 'back', title: 'back', press: { kind: 'brag', page: 0 } },
        { icon: 'trophy', cover: 'more', title: 'more', label: `next page, ${page} of ${pages}`, pips: [page, pages], press: { kind: 'brag', page: page % pages + 1 } },
      ]),
      ...ACHIEVEMENT_IDS.slice((page - 1) * BRAG_ROWS, page * BRAG_ROWS).map((id, i): Widget => {
        const { title, how } = achievement(id);
        const earned = found.includes(id);
        return chip([112 + (i % 2) * 182, 18 + (i >> 1) * 18, 178, 14], { title, on: earned, hint: earned ? how : halfOf(id), press: null, stars: SECRET_IDS.filter((each) => each === id).flatMap((each) => starsOf(showing.stars ?? [], each)) });
      }),
      { kind: 'words', x: 292, y: 249, words: showing.caption },
    ],
  };
};

// ---------- who is playing ----------
export const SHOWN = 15; // names that fit; anyone else can still type theirs
type Asking = { readonly names: readonly string[]; readonly name: string | null; readonly typed: string };
export const whoPage = ({ names, name, typed }: Asking, { tick, caption, seats = {} }: Pick<Showing, 'tick' | 'caption' | 'seats'>): Page => ({
  place: 'who are you?', step: 0, alt: 'type your name', scene: 'farm', zoom: 1, beasts: [],
  widgets: [
    ...cards([
      { icon: 'play', cover: 'play', title: 'play', press: typed === '' ? null : { kind: 'enter' }, hint: typed === '' ? NAMELESS : '' },
      ...(name === null ? [] : [{ icon: 'back', title: 'back', press: { kind: 'who' } } as const]),
    ]),
    { kind: 'field', box: FIELD_BOX, words: typed, blink: tick % 12 < 7 },
    { kind: 'words', x: 292, y: 83, words: caption },
    ...names.slice(0, SHOWN).map((each, i) => chip([110 + (i % 3) * 123, 98 + Math.floor(i / 3) * 31, 119, 28], { title: each, seat: seats[each] ?? NOBODY, on: each === name, press: { kind: 'player', name: each } })),
  ],
});

// ---------- map ----------
const HEAL = [254, 24, 124, 24] as const; // beside the health it fills
// One for every broken part. A part that is only hurt gets better when you heal.
const mendChips = ({ run, self }: At<'map'>, open: readonly Action[]): Widget[] =>
  PARTS.filter((part) => self.parts[part] === 0).map((part, i) => chip([110 + i * 91, 54, 89, 32], {
    wound: { self, part }, title: `mend: ${spoken(part)}`, note: priceOf(RULES.mend.cost, run), meter: self.parts[part], hint: `${RULES.mend.cost} DNA makes your broken ${part} whole again`, press: act(open.find((action) => action.do === 'mend' && action.part === part)),
  }));
// Beside the heal button, once it can be had: grey while the DNA is short, and gone when it is bought.
const RALLY = [382, 24, 92, 24] as const;
const rallyChip = (scene: At<'map'>, open: readonly Action[]): Widget[] => {
  if (!canRally(scene)) return [];
  const words = standsOf(scene.self.creature, 'player') > 1 ? 'last stands' : 'last stand';
  return [chip(RALLY, { kin: 'buy', title: words, note: priceOf(RULES.rally.cost, scene.run), hint: `brings your ${words} back. You can buy this once in each life`, press: act(open.find((action) => action.do === 'rally')) })];
};
const areaHint = (isOpen: boolean, isGrave: boolean, isLast: boolean): string => {
  if (isLast) return 'the last boss waits here. Beat the other five areas first';
  if (!isOpen) return "you beat this area's boss. Beat the other areas first";
  return isGrave ? 'your last body lies here' : '';
};
const mapPage = (game: Game, scene: At<'map'>, showing: Showing): Page => {
  const { run, self } = scene;
  const open = options(game);
  const cost = mutationCost(self);
  const huntIn = (id: AreaId): Press | null => act(open.find((action) => action.do === 'hunt' && action.area === id));
  return {
    place: 'hunt', step: 0, scene: showing.home ?? 'farm', ...resting(asItIs(self), SIDE, showing), alt: `${titleOf(self.creature)}, ${points(self.hp)} health, ${run.dna} dna`,
    widgets: [
      ...cards(AREA_IDS.map((id): CardText => ({
        icon: game.grave?.area === id ? 'bone' : id, title: placeName(id, roundOf(run) > 0, run), place: `${roundOf(run) > 0 ? 'mutated' : 'wild'} ${id}`,
        hint: areaHint(huntIn(id) !== null, game.grave?.area === id, isShut(run, id)), press: huntIn(id),
      }))),
      { kind: 'plate', x: 118, fighter: self, level: levelIn(run) }, ...livesSpots(self, 118),
      ...chartAt(198, 150, self),
      { kind: 'words', x: 330, y: 201, words: showing.caption },
      chip(HEAL, { kin: 'heal', ...healing(scene), press: act(open.find((action) => action.do === 'heal')) }),
      ...rallyChip(scene, open), ...mendChips(scene, open),
      ...(run.offer.length === 0 ? [] : [{ kind: 'words', x: 142, y: 201, words: 'mutations' } as const]),
      ...run.offer.map((id, i) => chip([110 + i * 123, 219, 120, 47], {
        gene: { creature: self.creature, id }, title: `${mutation(id).part}: ${spoken(mutation(id).name)}`, note: mutation(id).text, price: priceOf(cost, run), press: act(open.find((action) => action.do === 'mutate' && action.id === id)),
      })),
    ],
  };
};

// ---------- after a kill ----------
// Where you have eaten before there is no feast on offer. Its card stays in its place, grey, so the others do not move.
const withPicked = (list: readonly Action[]): (Action | null)[] => {
  const clean = !list.some(({ do: verb }) => verb === 'feast' || verb === 'inherit');
  return list.flatMap((action): (Action | null)[] => (clean && action.do === 'stalk' ? [null, action] : [action]));
};
const missedFeast = ({ tricked }: At<'spoils'>): Pick<CardText, 'note' | 'hint'> =>
  (tricked ? { note: 'it got away', hint: 'it was playing dead' } : { note: 'picked clean', hint: 'you ate here before' });
// What your last body wore, to pick one from: along the bottom, like at home. There are no cards then, so more than three get the whole width, and a fifth and a sixth stand on top at the left.
const oldChips = (self: At<'spoils'>['self'], old: readonly (Action & { readonly do: 'inherit' })[], caption: string): Widget[] => {
  const [from, pitch, across] = old.length > 3 ? [4, 118, 4] : [110, 123, 3];
  const top = old.length > across ? 168 : 219;
  return [
    { kind: 'words', x: from + 78, y: top - 18, words: 'one from your last body' }, { kind: 'words', x: 370, y: 201, words: caption },
    ...old.map((action, i) => {
      const { part, name, text } = mutation(action.id);
      const [column, y] = i < across ? [i, 219] : [i - across, top];
      return chip([from + column * pitch, y, pitch - 3, 47], { gene: { creature: self.creature, id: action.id }, title: `${part}: ${spoken(name)}`, note: text, press: act(action) });
    }),
  ];
};
const spoilsPage = (game: Game, scene: At<'spoils'>, showing: Showing): Page => {
  const { run, self } = scene;
  const old = options(game).flatMap((action) => (action.do === 'inherit' ? [action] : []));
  const list = withPicked(options(game)).flatMap((action): CardText[] => {
    if (action === null) return [{ icon: 'helix', cover: 'feast', title: 'feast', press: null, ...missedFeast(scene) }];
    const press = act(action);
    if (action.do === 'lick') return [{ icon: 'helix', cover: 'lick', title: 'lick wounds', press, ...gainOf.lick(scene) }];
    if (action.do === 'feast') return [{ icon: 'helix', cover: 'feast', title: 'feast', press, ...gainOf.feast(scene) }];
    if (action.do === 'stalk') return [{ icon: 'eye', cover: 'stalk', title: 'stalk', press, ...gainOf.stalk() }];
    if (action.do === 'leave') return [{ icon: 'back', cover: { leaving: self }, title: 'retreat', press, hint: 'go home. This area starts over, with the same boss' }];
    return [];
  });
  return {
    ...whereabouts(scene), ...resting(asItIs(self), FIELDWIDE, showing), alt: `${titleOf(self.creature)} won, ${points(self.hp)} health left`,
    widgets: [
      ...cards(list), { kind: 'plate', x: 226, fighter: self, level: levelIn(run) }, ...livesSpots(self, 226),
      ...(old.length === 0 ? [{ kind: 'words', x: 292, y: 230, words: showing.caption } as const] : oldChips(self, old, showing.caption)),
    ],
  };
};

// While it eats there is only one thing to press.
export const mealPage = (scene: At<'spoils'>, zoom: number): Page => ({
  ...whereabouts(scene), zoom, beasts: [], alt: `${titleOf(scene.self.creature)} is eating`, widgets: cards([{ icon: 'skip', cover: 'skip', title: 'skip', press: { kind: 'skip' } }]),
});

const beforeLife = (game: Game, scene: At<'lab'>, choice: Choice, showing: Showing): Page => {
  if (choice.bragging > 0) return bragPage(game, choice.bragging, showing);
  return choice.lab ? labPage(game, scene, choice, showing) : startPage(game, scene, choice, showing);
};
export const pageFor = (game: Game, choice: Choice, showing: Showing): Page => {
  const { scene } = game;
  if (choice.desk !== 'shut' && choice.desk !== 'record') return deskPage(choice.desk, showing, choice.sheet);
  switch (scene.at) {
    case 'lab': return beforeLife(game, scene, choice, showing);
    case 'map': return mapPage(game, scene, showing);
    case 'fight': return fightPage(game, scene, choice, showing);
    case 'spoils': return spoilsPage(game, scene, showing);
    case 'won': return winPage(wonAt(scene, showing.home ?? 'farm'), showing);
  }
};
