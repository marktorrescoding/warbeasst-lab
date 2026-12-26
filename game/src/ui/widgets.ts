import { titleOf } from '../rules/creature.ts';
import type { PodSide as Give } from '../places/lab.ts';
import type { AreaPlace } from '../places/places.ts';
import type { Creature } from '../rules/creature.ts';
import { standsOf } from '../rules/lives.ts';
import type { Fighter } from '../rules/fight.ts';
import type { Action } from '../rules/game.ts';
import type { MoveId, MutationId, Part } from '../rules/moves.ts';
import type { AreaId, SpeciesId, Stat } from '../rules/species.ts';
import { CREAM, GOLD, INK, STAGE } from './brush.ts';
import type { Effect } from './facts.ts';
import type { CoverId } from './covers.ts';
import { pictureOf, rgbOf } from './dots.ts';
import { paintHexagon } from './hexagon.ts';
import type { Icon } from './icons.ts';
import { paintChart } from './chart.ts';
import type { Rated } from './chart.ts';
import { paintLives } from './lives.ts';
import type { Desk } from './page.ts';
import { CAPTION, linesIn } from './pen.ts';
import { paintBar } from './partbars.ts';
import type { Pen } from './pen.ts';
import { paintCard, paintChip } from './controls.ts';
import { MOODS } from './pill.ts';
import type { Touch } from './pill.ts';
import { paintGift, paintGiftLabel, paintPart, paintSign } from './crossrow.ts';
import { paintPodCross } from './making.ts';
import { paintPod } from './pods.ts';
import type { About } from './howto.ts';
import { paintSheet } from './sheet.ts';
import type { Star } from './stars.ts';
import { sizeIn, tagsOf } from './tags.ts';
import type { OnlineDeed } from '../online/press.ts';

// What pressing something means: only a change to what you are about to choose, or something that really happens.
export type Lean =
  | { readonly kind: 'aim'; readonly part: Part }
  | { readonly kind: 'focus' }
  | { readonly kind: 'compare' }
  | { readonly kind: 'brag'; readonly page: number }
  | { readonly kind: 'parent'; readonly id: SpeciesId }
  | { readonly kind: 'lab'; readonly open: boolean } // from the start page into it, and back
  | { readonly kind: 'pod'; readonly side: Give | null } // opens the list of animals for it, or shuts it
  | { readonly kind: 'alone' } // empties the second pod
  | { readonly kind: 'give'; readonly part: Part; readonly side: Give }
  | { readonly kind: 'gift'; readonly side: Give }
  | { readonly kind: 'unite' }
  | { readonly kind: 'herd'; readonly from: Herd } // only the animals of one home in the list
  | { readonly kind: 'leaf'; readonly page: number }
  | { readonly kind: 'desk'; readonly to: Desk }
  | { readonly kind: 'sheet'; readonly at: number }; // of how to play
export type Deed =
  | { readonly kind: 'act'; readonly action: Action }
  | { readonly kind: 'skip' }
  | { readonly kind: 'credits' }
  | { readonly kind: 'who' }
  | { readonly kind: 'sound' }
  | { readonly kind: 'music' }
  | { readonly kind: 'enter' }
  | { readonly kind: 'restart' }
  | { readonly kind: 'rename' }
  | { readonly kind: 'forget' }
  | { readonly kind: 'player'; readonly name: string }
  | { readonly kind: 'online'; readonly what: OnlineDeed };
export type Press = Lean | Deed;
const SEATS = ['who', 'enter', 'restart', 'rename', 'forget', 'player'] as const; // about who plays, not about the fight
export type SeatDeed = Extract<Deed, { kind: (typeof SEATS)[number] }>;
export const isSeat = (what: Deed): what is SeatDeed => SEATS.some((kind) => kind === what.kind);
const DEEDS: readonly Press['kind'][] = ['act', 'skip', 'credits', 'who', 'sound', 'music', 'enter', 'restart', 'rename', 'forget', 'player', 'online'] satisfies readonly Deed['kind'][];
export const isLean = (what: Press): what is Lean => !DEEDS.includes(what.kind);

export type Pips = readonly [full: number, all: number, extra?: number]; // extra: what focus would add
type Box = readonly [number, number, number, number];
type Pressable = { readonly box: Box; readonly label: string; readonly hint: string; readonly press: Press | null; readonly on: boolean };
export type Gene = { readonly creature: Creature; readonly id: MutationId }; // a mutation, and the animal that would grow it
export type Wound = { readonly self: Fighter; readonly part: Part }; // an injured part, and the animal it is on
export type Herd = AreaId | 'farm' | 'all';
export type Origin = { readonly home: AreaId | 'farm'; readonly extinct: boolean; readonly face?: SpeciesId }; // where an animal comes from
export type Seated = { readonly creature: Creature | null; readonly place: AreaPlace | null }; // who plays: their animal, or none yet, and where it is; null is the farm
export type Cover = CoverId | { readonly leaving: Fighter } | { readonly seat: Seated }; // the picture on a button; leaving: this animal, walking away
export type Odds = { readonly hit: number; readonly critical: number }; // from 0 to 1, for a blow at this enemy
export type Kin = 'plain' | 'heal' | 'buy' | 'go' | 'leaf back' | 'leaf on' | 'done' | 'close' | 'focus' | 'compare' | 'label'; // what a chip is for, told by its look
export type Widget =
  | (Pressable & { readonly kind: 'card'; readonly icon: Icon; readonly title: string; readonly note: string; readonly level: number; readonly move: MoveId | null; readonly place: AreaPlace | null; readonly cover: Cover | null; readonly effects: readonly Effect[]; readonly kills: Pips; readonly pips: Pips; readonly odds: Odds | null }) // move: which attack it is; kills: how many it still needs for its next level
  | (Pressable & { readonly kind: 'chip'; readonly kin: Kin; readonly icon: Icon | null; readonly title: string; readonly note: string; readonly price: string; readonly meter: number; readonly left: Pips | null; readonly gene: Gene | null; readonly cover: Cover | null; readonly origin: Origin | null; readonly wound: Wound | null; readonly seat: Seated | null; readonly stars: readonly Star[] })
  | (Pressable & { readonly kind: 'spot' })
  | { readonly kind: 'sheet'; readonly at: number; readonly about: About } // how to play, over everything else
  | { readonly kind: 'plate'; readonly x: number; readonly fighter: Fighter; readonly level: number; readonly name?: string }
  | { readonly kind: 'bar'; readonly part: Exclude<Part, 'body'>; readonly full: number; readonly under: boolean; readonly box: Box } // what is left of a part of yours, over it or under it
  | { readonly kind: 'chart'; readonly x: number; readonly y: number; readonly animals: readonly Rated[] }
  // the lab
  | (Pressable & { readonly kind: 'pod'; readonly side: Give; readonly id: SpeciesId | null; readonly sure: boolean; readonly open: boolean; readonly power: boolean; readonly drained: number; readonly mix: Readonly<Record<Part, Give>> | null; readonly tick: number; readonly scale: number }) // sure: picked, not only pointed at
  | (Pressable & { readonly kind: 'sign'; readonly id: SpeciesId | null; readonly power: boolean; readonly title: string })
  | (Pressable & { readonly kind: 'part'; readonly part: Part; readonly side: Give; readonly id: SpeciesId })
  | { readonly kind: 'hexagon'; readonly x: number; readonly y: number; readonly creature: Creature; readonly unseen: boolean; readonly lost: Readonly<Partial<Record<Stat, number>>> }
  | (Pressable & { readonly kind: 'gift'; readonly side: Give | null; readonly name: string; readonly text: string; readonly lacks: boolean })
  | { readonly kind: 'between'; readonly box: Box; readonly choose: boolean } // the two abilities
  | { readonly kind: 'cross'; readonly creature: Creature; readonly unseen: boolean; readonly brew: number | null; readonly words: string; readonly trouble: boolean; readonly tick: number }
  | { readonly kind: 'board'; readonly box: Box } // behind a list
  | { readonly kind: 'words'; readonly x: number; readonly y: number; readonly words: string }
  | { readonly kind: 'icon'; readonly x: number; readonly y: number; readonly icon: Icon }
  | { readonly kind: 'field'; readonly box: Box; readonly words: string; readonly blink: boolean };
export type Of<Kind extends Widget['kind']> = Extract<Widget, { kind: Kind }>;

const healthTint = (hp: number): readonly [string, string] => {
  if (hp > 0.5) return ['#3fa66a', '#8fdc8a'];
  return hp > 0.25 ? ['#d8932f', '#ffd268'] : ['#b52f45', '#f27a72'];
};

const paintTag = (pen: Pen, words: string, mood: keyof typeof MOODS, [x, y, w, h]: Box): void => {
  pen.slab([x, y, w, h], INK, 3.5);
  pen.text(words, x + w / 2, y + (mood === 'rage' ? 1.25 : 2), MOODS[mood], { align: 'middle', size: sizeIn(mood) });
};
// Lives left, and lives used up: a patched-up heart each, grey once it is gone.
const HEART = 13;
const spent = (colour: string): string => {
  const [r, g, b] = rgbOf(colour);
  const light = ((r * 0.3 + g * 0.59 + b * 0.11) / 255) * 40;
  return `rgb(${[186, 170, 142].map((low) => Math.round(low + light)).join(' ')})`;
};
const paintStands = (pen: Pen, x: number, last: number, most: number): number => {
  const stands = Math.max(last, most);
  for (let k = 0; k < stands; k++) pen.dots(k < last ? pictureOf('heart') : pictureOf('heart', undefined, spent, 'spent'), x - k * HEART, 26);
  return stands;
};
const paintPlate = (pen: Pen, { x, fighter, level, name: given }: Of<'plate'>): void => {
  const { creature, hp, last, rank } = fighter;
  const [main, bright] = healthTint(hp);
  pen.slab([x, 24, 132, 24], INK, 5);
  pen.slab([x + 1, 25, 130, 22], CREAM, 4);
  const grade = `Lv. ${level}`;
  const room = 119 - paintStands(pen, x + 118, last, standsOf(creature, rank)) * HEART - paintLives(pen, x, fighter) - pen.width(grade);
  const name = given ?? titleOf(creature);
  pen.text(name, x + 6, 28, '#2b1d3f', { room });
  pen.text(grade, x + 10 + Math.min(room, pen.width(name)), 28, '#8f5710');
  pen.slab([x + 6, 38, 120, 5.5], INK, 2.75);
  if (hp > 0) {
    pen.slab([x + 6.75, 38.75, hp * 118.5, 4], main, 2);
    pen.slab([x + 8, 39.25, hp * 118.5 - 2.5, 1], bright, 0.5);
  }
  for (const { words, mood, box } of tagsOf(fighter, x)) paintTag(pen, words, mood, box);
};

// What you are typing. The real text box lies over it, unseen.
const paintField = (pen: Pen, { box: [x, y, w, h], words, blink }: Of<'field'>): void => {
  pen.slab([x, y, w, h], GOLD, 6);
  pen.slab([x + 2, y + 2, w - 4, h - 4], INK, 4.5);
  const middle = x + (w >> 1);
  pen.text(words, middle, y + h / 2 - 6, CREAM, { size: 1.8, align: 'middle', room: w - 24 });
  if (blink) pen.slab([middle + (words === '' ? 0 : Math.min(w - 24, pen.width(words, { size: 1.8 })) / 2 + 2), y + h / 2 - 7, 1.5, 14], GOLD, 0.75);
};

// Long ones take a second line, above the first, before they get smaller. The further from the middle of the screen, the less room there is.
export const layWords = ({ x, y, words }: Pick<Of<'words'>, 'x' | 'y' | 'words'>, widthOf: (words: string) => number): { readonly lines: readonly string[]; readonly room: number; readonly box: Box } => {
  const room = Math.min(CAPTION, 2 * Math.min(x, STAGE.w - x) - 24);
  const lines = linesIn(words, room, widthOf);
  const more = (lines.length - 1) * 9;
  const width = Math.min(room, Math.max(...lines.map(widthOf))) + 16;
  return { lines, room, box: [x - width / 2, y - more, width, 15 + more] };
};
const paintWords = (pen: Pen, widget: Of<'words'>): void => {
  if (widget.words === '') return;
  const { lines, room, box } = layWords(widget, (part) => pen.width(part));
  pen.slab(box, INK, 5);
  for (const [i, line] of lines.entries()) pen.text(line, widget.x, box[1] + 4 + i * 9, CREAM, { align: 'middle', room, raw: i > 0 });
};

type InLab = Of<'pod' | 'sign' | 'part' | 'hexagon' | 'gift' | 'between' | 'cross' | 'board'>;
const LAB_KINDS: readonly string[] = ['pod', 'sign', 'part', 'hexagon', 'gift', 'between', 'cross', 'board'] satisfies readonly InLab['kind'][];
const isInLab = (widget: Widget): widget is InLab => LAB_KINDS.includes(widget.kind);
const paintInLab = (pen: Pen, widget: InLab, touch: Touch): void => {
  switch (widget.kind) {
    case 'pod': { paintPod(pen, widget, touch); break; }
    case 'sign': { paintSign(pen, widget, touch); break; }
    case 'part': { paintPart(pen, widget, touch); break; }
    case 'hexagon': { paintHexagon(pen, widget); break; }
    case 'gift': { paintGift(pen, widget, touch); break; }
    case 'between': { paintGiftLabel(pen, widget.box, widget.choose); break; }
    case 'cross': { paintPodCross(pen, widget); break; }
    case 'board': { pen.slab(widget.box, 'rgba(20,14,40,.86)', 0); }
  }
};
const paintStill = (pen: Pen, widget: Exclude<Widget, InLab | Of<'card' | 'chip'>>): void => {
  switch (widget.kind) {
    case 'spot': break;
    case 'bar': { paintBar(pen, widget); break; }
    case 'sheet': { paintSheet(pen, widget.at, widget.about); break; }
    case 'field': { paintField(pen, widget); break; }
    case 'plate': { paintPlate(pen, widget); break; }
    case 'chart': { paintChart(pen, widget); break; }
    case 'icon': {
      pen.slab([widget.x - 3, widget.y - 2, 17, 15], INK, 4);
      pen.icon(widget.icon, widget.x, widget.y, CREAM, 11);
      break;
    }
    case 'words': { paintWords(pen, widget); }
  }
};
export const paint = (pen: Pen, widget: Widget, touch: Touch = 'none'): void => {
  if (widget.kind === 'card') paintCard(pen, widget, touch);
  else if (widget.kind === 'chip') paintChip(pen, widget, touch);
  else if (isInLab(widget)) paintInLab(pen, widget, 'press' in widget && widget.press === null ? 'none' : touch); // only what can be pressed answers
  else paintStill(pen, widget);
};
