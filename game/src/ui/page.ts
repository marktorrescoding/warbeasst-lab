import type { PodSide as Give } from '../places/lab.ts';
import type { AreaPlace, PlaceId } from '../places/places.ts';
import type { Creature } from '../rules/creature.ts';
import type { Fighter, Side } from '../rules/fight.ts';
import type { Action, Run, Scene } from '../rules/game.ts';
import type { MoveId, Part } from '../rules/moves.ts';
import { lastNameOf } from '../rules/pack.ts';
import { area, STARTERS } from '../rules/species.ts';
import type { AreaId, SpeciesId } from '../rules/species.ts';
import type { Quiet } from '../sound/speaker.ts';
import { woundsOf } from '../art/animal.ts';
import type { Gone } from '../art/animal.ts';
import type { Beast } from './beast.ts';
import type { Effect } from './facts.ts';
import type { Icon } from './icons.ts';
import { standAlone } from './camera.ts';
import type { Doing } from './motion.ts';
import { poseFor } from './motion.ts';
import type { Remains } from './remains.ts';
import { spokenStars } from './stars.ts';
import type { Star, Starred } from './stars.ts';
import type { Cover, Gene, Herd, Kin, Odds, Origin, Pips, Press, Seated, Widget, Wound } from './widgets.ts';

// What every page is made of.

// What you are leaning toward before you commit. None of it changes the game.
export type Desk = 'shut' | 'open' | 'sure' | 'rename' | 'forget' | 'record' | 'howto' | 'lab howto'; // the settings, their questions, your records, and how to play the game and the lab
export type Choice = { readonly aim: Part; readonly focus: boolean; readonly compare: boolean; readonly bragging: number; readonly parents: readonly [SpeciesId, SpeciesId]; readonly mix: Readonly<Record<Part, Give>>; readonly ability: Give; readonly lab: boolean; readonly pod: Give | null; readonly made: boolean; readonly herd: Herd; readonly leaf: number | null; readonly sheet: number; readonly desk: Desk };
export const UNDECIDED: Choice = { aim: 'body', focus: false, compare: false, bragging: 0, parents: ['dog', 'dog'], mix: { head: 0, body: 1, legs: 1, tail: 0 }, ability: 0, lab: false, pod: null, made: false, herd: 'all', leaf: null, desk: 'shut', sheet: 0 };

// You keep aiming where you aimed last, until that part breaks. Every fight starts on the body.
export const aimAfter = (before: Scene, after: Scene, aim: Part): Part =>
  (before.at === 'fight' && after.at === 'fight' && after.fight.foe.parts[aim] > 0 ? aim : 'body');

// On the start page a click picks one animal. In the lab it goes into the pod that is open. One animal alone is in both places: the second pod is then empty.
export const picking = (choice: Choice, id: SpeciesId): Choice => {
  if (!choice.lab) return { ...choice, parents: [id, id] };
  const [first, second] = choice.parents;
  const parents = choice.pod === 1 ? [first, id] as const : [id, first === second ? id : second] as const;
  return { ...choice, parents, made: choice.made && parents.join() === choice.parents.join() };
};

// A new life starts as whatever you picked last. If that was only the dog, or it is gone, it starts as the first animal you beat.
export const afresh = (choice: Choice, scene: Scene): Choice => {
  const calm = { ...choice, lab: false, pod: null, made: false, herd: 'all', leaf: null } as const;
  if (scene.at !== 'lab') return calm;
  const [first, second] = choice.parents;
  if (choice.parents.every((id) => scene.parents.includes(id)) && (first !== 'dog' || second !== 'dog')) return { ...calm, leaf: 0 };
  const id = scene.parents.find((each) => !STARTERS.includes(each)) ?? 'dog';
  return { ...calm, leaf: 0, parents: [id, id] };
};

// The controls, and under them the world: where it is, who is in it and how far back the camera stands.
type World = { readonly scene: PlaceId; readonly zoom: number; readonly beasts: readonly Beast[]; readonly remains?: Remains | null }; // remains: your last body
export type Page = World & { readonly place: string; readonly step: number; readonly alt: string; readonly widgets: readonly Widget[] };
export type At<Place extends Scene['at']> = Extract<Scene, { at: Place }>;
// A fight against another player: what both animals are called, and whether your move is already on its way.
export type Versus = { readonly place: string; readonly words: string; readonly waits: boolean; readonly names: Readonly<Record<Side, string>>; readonly levels: Readonly<Record<Side, number>> };
export type Showing = {
  readonly stars?: readonly Starred[]; // of whoever plays
  readonly versus?: Versus; readonly also?: readonly CardText[]; // also: more cards for the page, where there is a server
  readonly notice?: string; // for the start page, when nothing is pointed at
  readonly tick: number; readonly dots: number; // screen pixels for each pixel of the picture
  readonly doing: Readonly<Record<Side, Doing>> | null; readonly flash: Side | null; readonly shed?: Partial<Record<Side, number>>; readonly caption: string; readonly calm: boolean;
  readonly typed?: string; readonly names?: readonly string[]; // what is being written, and who plays here
  readonly seats?: Readonly<Record<string, Seated>>; // the animal and the area of each of them
  readonly home?: PlaceId; // where you are between fights
  readonly over?: Press | null; // what the pointer or the keyboard is on
  readonly brew?: number; // how long two animals have been becoming one
  readonly player?: string; readonly quiet?: Quiet;
};

export const act = (action: Action | undefined): Press | null => (action === undefined ? null : { kind: 'act', action });

export type CardText = { readonly icon: Icon; readonly title: string; readonly label?: string; readonly note?: string; readonly pips?: Pips; readonly hint?: string;
  readonly effects?: readonly Effect[]; readonly kills?: Pips; readonly move?: MoveId | null; readonly place?: AreaPlace | null; readonly cover?: Cover | null; // move: which one it is, for its colour
  readonly level?: number; readonly odds?: Odds | null; readonly press: Press | null };
const PLAIN = { note: '', pips: [0, 0], hint: '', effects: [], kills: [0, 0], move: null, place: null, cover: null, level: 0, odds: null } as const satisfies Partial<CardText>;
const readOut = ({ title, note, level, effects, kills: [made, all] }: Required<Omit<CardText, 'label'>>): string =>
  [title, level > 0 ? `level ${level}` : '', note.replace('\n', ', '), ...effects.map(({ word }) => word), all > 0 ? `${all - made} more to level ${level + 1}` : ''].filter((words) => words !== '').join(', ');
export const cards = (list: readonly CardText[]): Widget[] => {
  const pitch = Math.min(46, Math.floor(248 / list.length));
  return list.map((text, i) => {
    const card = { ...PLAIN, ...text, cover: text.cover ?? (text.icon === 'back' ? 'back' : null) } as const; // every way back looks the same
    return { ...card, kind: 'card', box: [5, 22 + i * pitch, 93, pitch - 5], on: false, label: text.label ?? readOut(card) };
  });
};

type ChipText = { readonly title: string; readonly icon?: Icon; readonly label?: string; // read aloud, when the title is only a sign
  readonly note?: string; readonly on?: boolean; readonly meter?: number; readonly hint?: string; readonly press: Press | null; readonly kin?: Kin; readonly price?: string; readonly left?: Pips; readonly gene?: Gene; readonly cover?: Cover; readonly origin?: Origin; readonly wound?: Wound; readonly seat?: Seated; readonly stars?: readonly Star[] };
const PLAIN_CHIP = { icon: null, note: '', price: '', on: false, meter: -1, hint: '', kin: 'plain', left: null, gene: null, cover: null, origin: null, wound: null, seat: null, stars: [] } as const satisfies Partial<Omit<Extract<Widget, { kind: 'chip' }>, 'kind'>>;
export const chip = (box: readonly [number, number, number, number], text: ChipText): Widget => {
  const all = { ...PLAIN_CHIP, ...text };
  return { ...all, kind: 'chip', box, label: text.label ?? [`${all.title}${spokenStars(all.stars)}`, all.note, all.price].filter((words) => words !== '').join(', ') };
};

// Places have names, so every word gets a capital.
export const anOf = (name: string): string => `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`;
const titled = (words: string): string => words.replaceAll(/\b[a-z]/g, (letter) => letter.toUpperCase());
// Once the areas have mutated, the one where the last boss waits is called after it.
const lastPlace = (id: AreaId): string => {
  const owner = titled(lastNameOf(id));
  return `${owner}${owner.endsWith('s') ? "'" : "'s"} ${titled(area(id).mutated.split(' ').at(-1) ?? '')}`; // Broken Peaks: Ghost Saber's Peaks
};
export const placeName = (id: AreaId, mutated: boolean, { last }: Pick<Run, 'last'>): string => {
  if (!mutated) return titled(area(id).name);
  return id === last ? lastPlace(id) : titled(area(id).mutated);
};
// The second time round, every place has gone wrong and has a new name. An area you have just beaten stays as it was until you leave it.
export const isMutated = ({ at, run, hunt }: At<'fight'> | At<'spoils'>): boolean => run.beaten[hunt.area] - Number(at === 'spoils' && hunt.step === hunt.foes.length - 1) > 0;
export const whereabouts = (scene: At<'fight'> | At<'spoils'>): Pick<Page, 'place' | 'scene' | 'step'> => {
  const { hunt } = scene;
  const bad = isMutated(scene);
  return { step: hunt.step + 1, place: placeName(hunt.area, bad, scene.run), scene: `${bad ? 'mutated' : 'wild'} ${hunt.area}` };
};

// One animal with nothing to do, somewhere between two edges of the screen.
type Resting = { readonly creature: Creature; readonly hp?: number; readonly broken?: readonly Gone[] };
export const resting = ({ creature, hp = 1, broken = [] }: Resting, room: readonly [number, number], { tick, dots, doing }: Showing): Pick<Page, 'zoom' | 'beasts'> => {
  const { x, zoom, growth } = standAlone(creature, room, dots);
  return { zoom, beasts: [{ x, growth, creature, broken, flip: false, lunge: 0, stage: poseFor(doing?.you ?? { kind: 'waiting' }, hp, tick, 3), flash: false, mark: null, glint: false, down: false, moods: [], shade: null }] };
};
export const asItIs = (self: Fighter): Resting => ({ creature: self.creature, hp: self.hp, broken: woundsOf(self) });
export const FIELD_BOX = [192, 52, 200, 28] as const;
export const SIDE = [292, 478] as const;
export const FIELDWIDE = [106, 478] as const;
