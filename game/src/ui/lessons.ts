import { draw, geneOf, reachOf, SHEET } from '../art/animal.ts';
import { born, purebred } from '../rules/creature.ts';
import { RULES } from '../rules/balance.ts';
import { oddsOf } from '../rules/aim.ts';
import { begin, fighter } from '../rules/fight.ts';
import { PARTS } from '../rules/moves.ts';
import type { Status } from '../rules/moves.ts';
import type { SpeciesId } from '../rules/species.ts';
import { CREAM, GOLD, INK, makeCanvas } from './brush.ts';
import { paintCard } from './controls.ts';
import { effectsFor, killsFor, levelShown, powerShown } from './facts.ts';
import type { Lesson } from './howto.ts';
import { poseFor } from './motion.ts';
import type { Doing } from './motion.ts';
import type { Pen } from './pen.ts';
import { pictureOf } from './dots.ts';
import { MOODS } from './pill.ts';
import { OTHER } from './crossrow.ts';

// The small pictures on the how to play sheets, made of the same animals, signs and buttons as the game itself. Each is about 149 wide and 35 high; on a sheet of five rows or more it is a sign of 15 by 15.
type Box = readonly [number, number, number, number];
const SOFT = '#8a76b8';
const DARK = '#120d22';
const BLUE = '#6fc3e8';
const ORANGE = '#f0905a';
const LID = '#6b569c';
const ADDED = 'rgba(255,255,255,.62)'; // what focus would add, as on an attack

type Shot = { readonly doing?: Doing; readonly flip?: boolean; readonly dx?: number; readonly dy?: number };
const TAKEN = new Map<string, HTMLCanvasElement>();
// The head of an animal, close up.
const face = (id: SpeciesId, [w, h]: readonly [number, number], { doing = { kind: 'waiting' }, flip = false, dx = 0, dy = 0 }: Shot): HTMLCanvasElement => {
  const key = [id, w, h, doing.kind, flip, dx, dy].join(' ');
  const known = TAKEN.get(key);
  if (known !== undefined) return known;
  const gene = geneOf(born(purebred(id)));
  const [across, up] = reachOf(gene).spots.head;
  const whole = makeCanvas(SHEET.w, SHEET.h);
  whole.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(draw(gene, { ...poseFor(doing, 1, 10, 0) })), SHEET.w, SHEET.h), 0, 0);
  const canvas = makeCanvas(w, h);
  const context = canvas.getContext('2d');
  if (context !== null && flip) {
    context.translate(w, 0);
    context.scale(-1, 1);
  }
  context?.drawImage(whole, Math.round(w / 2 - SHEET.x - across + dx), Math.round(h / 2 - SHEET.y + up + dy));
  TAKEN.set(key, canvas);
  return canvas;
};
const frame = (pen: Pen, id: SpeciesId, [x, y, w, h]: Box, back: string, shot: Shot = {}): void => {
  pen.slab([x - 1, y - 1, w + 2, h + 2], DARK, 3);
  pen.slab([x, y, w, h], back, 2);
  pen.inside([x, y, w, h], 2, () => { pen.picture(face(id, [w, h], shot), [x, y, w, h]); });
};
const arrow = (pen: Pen, x: number, y: number, colour: string = SOFT): void => {
  pen.rect(x, y - 0.6, 6, 1.2, colour);
  stroke(pen, `M${x + 4} ${y - 2.6}l2.8 2.6l-2.8 2.6`, colour);
};
const stroke = (pen: Pen, path: string, colour: string): void => {
  Object.assign(pen.context, { strokeStyle: colour, lineWidth: 1.4, lineCap: 'round', lineJoin: 'round' });
  pen.context.stroke(new Path2D(path));
};
type Row = { readonly x: number; readonly y: number; readonly w: number; readonly full: number; readonly extra?: number; readonly colour?: string };
const pips = (pen: Pen, { x, y, w, full, extra = 0, colour = '#ffffff' }: Row): void => {
  const more = full + extra === RULES.full ? GOLD : ADDED;
  const tint = (k: number): string => (k < full ? colour : more);
  for (let k = 0; k < RULES.full; k++) pen.slab([x + k * (w + 1.5), y, w, 3.6], k < full + extra ? tint(k) : DARK, 1.8);
};

const guardRow = (pen: Pen, [x, y]: readonly [number, number], mine: number, theirs: number): void => {
  const held = mine >= theirs;
  pen.icon('guard', x + 8, y, BLUE, 12);
  pips(pen, { x: x + 24, y: y + 4.4, w: 4.5, full: mine, colour: BLUE });
  stroke(pen, held ? `M${x + 66} ${y + 6}l2.6 2.8l5 -5.6` : `M${x + 66.5} ${y + 3.4}l6 6m0 -6l-6 6`, held ? '#8fe8a0' : '#ff8b98');
  pen.icon('bite', x + 82, y, ORANGE, 12);
  pips(pen, { x: x + 98, y: y + 4.4, w: 4.5, full: theirs, colour: ORANGE });
};
// A dog's first bite at a hare, on the same button as in a fight.
const attackButton = (pen: Pen, box: Box): void => {
  const [you, foe] = [fighter(born(purebred('dog')), 'player'), fighter(born(purebred('hare')), 'prey')];
  const fight = { ...begin({ seed: 1 }, you, foe), you: { ...you, charge: { ...you.charge, bite: RULES.start } } };
  const plan = { move: 'bite', aim: 'body', focus: false } as const;
  paintCard(pen, {
    kind: 'card', box, icon: 'bite', title: 'bite', note: powerShown(fight.you, plan), level: levelShown(you.creature, 'bite'), move: 'bite', place: null, cover: null, on: false, label: '', hint: '',
    effects: effectsFor(fight, 'bite'), kills: killsFor(you.creature, 'bite'), pips: [RULES.start, RULES.full, 0], odds: oddsOf(fight, 'you', plan), press: { kind: 'desk', to: 'howto' },
  }, 'none');
};
// The pointer that stands over the part you aim at.
const pointer = (pen: Pen, x: number, y: number): void => {
  for (let k = 0; k < 6; k++) pen.rect(x - 5 + k, y - 1 + k, 11 - k * 2, 1, '#1a1430');
  for (let k = 0; k < 4; k++) pen.rect(x - 3 + k, y + k, 7 - k * 2, 1, '#ff8f86');
};

// Three statuses as three bars in their own colours, for the rows that explain them.
const moods = (pen: Pen, [x, y]: readonly [number, number], all: readonly Status[]): void => {
  for (const [k, status] of all.entries()) pen.slab([x + 4, y + 1 + k * 5, 13, 3.6], MOODS[status], 1.8);
};
const PICTURES: Readonly<Record<Lesson, (pen: Pen, x: number, y: number) => void>> = {
  turn: (pen, x, y) => {
    pen.icon('guard', x + 9, y + 25, BLUE, 15);
    arrow(pen, x + 29, y + 33);
    frame(pen, 'cat', [x + 42, y + 17, 44, 31], '#4a7a5a');
    arrow(pen, x + 91, y + 33);
    frame(pen, 'pig', [x + 103, y + 17, 40, 31], '#7a4a5a', { flip: true, dx: -9 });
  },
  charge: (pen, x, y) => {
    pen.icon('bite', x + 21, y + 24, ORANGE, 11);
    pips(pen, { x: x + 8, y: y + 43, w: 5, full: 1 });
    arrow(pen, x + 53, y + 33);
    pen.icon('bite', x + 73, y + 17, '#ffb03c', 21);
    pips(pen, { x: x + 72, y: y + 43, w: 9.5, full: RULES.ripe.poison });
    const flag = x + 72 + (RULES.ripe.poison - 1) * 11 + 4.75;
    pen.slab([flag - 18, y + 29.5, 36, 9.5], INK, 3.2);
    pen.ring([flag - 18, y + 29.5, 36, 9.5], CREAM, 3.2, 0.5);
    pen.tip(flag, y + 39, 2, INK);
    pen.text('poisons', flag, y + 30.6, MOODS.poison, { size: 0.8, align: 'middle' });
  },
  guard: (pen, x, y) => {
    guardRow(pen, [x, y + 17], 4, 3);
    guardRow(pen, [x, y + 34], 2, 5);
  },
  watch: (pen, x, y) => {
    frame(pen, 'wolf', [x + 38, y + 10, 58, 42], '#4a5a8a', { doing: { kind: 'threatening', motion: 'bite' }, flip: true, dx: -14, dy: -24 });
    arrow(pen, x + 102, y + 31);
    pen.icon('bite', x + 118, y + 23, ORANGE, 16);
  },
  card: (pen, x, y) => { attackButton(pen, [x + 28, y + 13, 93, 37]); },
  aim: (pen, x, y) => {
    frame(pen, 'bull', [x + 48, y + 14, 90, 34], '#8a6a3a', { dy: 4 });
    pointer(pen, x + 93, y + 10);
  },
  focus: (pen, x, y) => {
    pen.slab([x + 20, y + 28, RULES.focus * 12 + 4, 11], INK, 4.5);
    for (let k = 0; k < RULES.focus; k++) pen.dots(k < RULES.focus - 1 ? pictureOf('eye open') : pictureOf('eye shut', undefined, () => LID, LID), x + 23 + k * 12, y + 30);
    arrow(pen, x + 32 + RULES.focus * 12, y + 33);
    pips(pen, { x: x + 84, y: y + 31.2, w: 7.5, full: RULES.start, extra: RULES.focusCharge });
  },
  level: (pen, x, y) => {
    for (const [i, level] of [1, 2].entries()) {
      const at = x + 22 + i * 66;
      pen.icon('bite', at + 9, y + 16, i === 0 ? ORANGE : '#ffb03c', 16 + i * 4);
      pen.slab([at + 5, y + 38, 26, 9], INK, 3);
      pen.text(`Lv. ${level}`, at + 18, y + 39, GOLD, { size: 0.86, align: 'middle' });
    }
    pen.icon('skull', x + 58, y + 17, CREAM, 11);
    arrow(pen, x + 61, y + 33);
  },
  moves: (pen, x, y) => { pen.icon('leg', x + 3, y, ORANGE, 15); },
  broken: (pen, x, y) => { pen.icon('bone', x + 3, y, '#ff8b98', 15); },
  status: (pen, x, y) => { moods(pen, [x, y], ['bleed', 'poison', 'stun']); },
  more: (pen, x, y) => { moods(pen, [x, y], ['blind', 'fear', 'rage']); },
  stand: (pen, x, y) => { pen.dots(pictureOf('heart'), x + 4, y + 2); },
  spoils: (pen, x, y) => { pen.icon('skull', x + 3, y, CREAM, 15); },
  retreat: (pen, x, y) => { pen.icon('back', x + 3, y, '#c9a8ff', 15); },
  dna: (pen, x, y) => { pen.icon('helix', x + 3, y, '#8fd0ff', 15); },
  death: (pen, x, y) => { pen.icon('bone', x + 3, y, CREAM, 15); },
  goal: (pen, x, y) => { pen.icon('trophy', x + 3, y, GOLD, 15); },
  pods: (pen, x, y) => {
    frame(pen, 'lion', [x + 4, y + 17, 40, 31], '#2f8a62');
    pen.icon('helix', x + 50, y + 25, GOLD, 15);
    frame(pen, 'boar', [x + 70, y + 17, 40, 31], '#2a7f93', { flip: true });
    arrow(pen, x + 115, y + 33);
    pen.icon('paw', x + 127, y + 24, CREAM, 16);
  },
  parts: (pen, x, y) => {
    for (const [i, part] of PARTS.entries()) {
      const [ground, on] = [i % 2 === 0 ? GOLD : OTHER.face, i % 2 === 0 ? '#2b1d3f' : '#ffffff'];
      pen.slab([x + 8 + i * 34, y + 21, 26, 22], ground, 6);
      const image = pictureOf(`aim ${part}`, undefined, (colour) => (colour === '#010101' ? on : ground), `lesson ${ground}`);
      pen.picture(image, [x + 21 + i * 34 - image.width * 0.375, y + 32 - image.height * 0.375, image.width * 0.75, image.height * 0.75]);
    }
  },
  gift: (pen, x, y) => {
    frame(pen, 'mammoth', [x + 30, y + 17, 48, 31], '#3579ab', { dy: 4 });
    arrow(pen, x + 86, y + 33);
    pen.icon('special', x + 100, y + 23, GOLD, 18);
  },
  limit: (pen, x, y) => {
    pen.slab([x + 38, y + 23, 74, 18], CREAM, 5);
    pen.text('6', x + 50, y + 28, '#8f5710');
    pen.text('-2', x + 60, y + 28, '#b3202c');
    arrow(pen, x + 78, y + 32, '#8f5710');
    pen.text('4', x + 94, y + 28, '#b3202c');
  },
  health: (pen, x, y) => { pen.dots(pictureOf('heart'), x + 4, y + 2); },
  attack: (pen, x, y) => { pen.icon('bite', x + 3, y, ORANGE, 15); },
  defense: (pen, x, y) => { pen.icon('guard', x + 3, y, BLUE, 15); },
  speed: (pen, x, y) => { pen.icon('paw', x + 3, y, '#8fe8a0', 15); },
  dodge: (pen, x, y) => { pen.icon('again', x + 3, y, '#c9a8ff', 15); },
  senses: (pen, x, y) => { pen.icon('eye', x + 3, y, GOLD, 15); },
};
export const paintLesson = (pen: Pen, lesson: Lesson, x: number, y: number): void => { PICTURES[lesson](pen, x, y); };
