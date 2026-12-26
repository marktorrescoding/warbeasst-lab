import { layStars, widthOf } from './starry.ts';
import { paintAim } from './aim.ts';
import { GOLD, INK } from './brush.ts';
import { paintAttack } from './attack.ts';
import { coloursOf, coverOf, isLow, startOf } from './covers.ts';
import { DOT, dull, pictureOf } from './dots.ts';
import { FACE, faceOf } from './faces.ts';
import { homeSkin, homeStrip, stoneRim } from './homes.ts';
import type { Icon } from './icons.ts';
import { markFor, markOn } from './marks.ts';
import { linesIn } from './pen.ts';
import type { Pen } from './pen.ts';
import { AREAS, edgeOf, EMPTY, growthOf, GROWTHS, KINS, MOVES, outline, paintPill, PICKED, SHUT, skin, STONE } from './pill.ts';
import type { Box, Skin, Touch } from './pill.ts';
import { hasOwn, LOOKS, paintLabel, paintOwn } from './plain.ts';
import { portraitOf } from './portrait.ts';
import { LEAVING, rearOf } from './rear.ts';
import { sceneryOf } from './scenery.ts';
import { laySeat, paintSeat, seatSkin } from './seated.ts';
import type { Cover, Gene, Of, Origin, Wound } from './widgets.ts';

// What is on each button.

const coverSkin = (cover: Cover): Skin => {
  if (typeof cover === 'string') return skin(...coloursOf(cover));
  return 'seat' in cover ? seatSkin(cover.seat) : skin(...LEAVING);
};
// A picture keeps the size of its pixels: it stands on the bottom of the button, and whatever is too high is cut off.
const lay = (pen: Pen, picture: HTMLCanvasElement, [x, y, w, h]: Box): void => {
  const high = (picture.height * w) / picture.width;
  pen.picture(picture, [x, y + h - high, w, high]);
};
const layCover = (pen: Pen, cover: Cover, box: Box, shut: boolean): void => {
  if (typeof cover === 'object' && 'seat' in cover) {
    laySeat(pen, cover.seat, box);
    return;
  }
  const [x, y, w, h] = box;
  const high = Math.round(h / DOT);
  pen.dots(typeof cover === 'string' ? coverOf(cover, high, shut) : rearOf(cover.leaving, [Math.round(w / DOT), high], shut), x, y);
};

// Two signs tell you something: what is still locked, and the area where your last body lies.
export const signOn = ({ icon, place }: Pick<Of<'card'>, 'icon' | 'place'>): Icon | null => (icon === 'lock' || (icon === 'bone' && place !== null) ? icon : null);
const PITCH = 9;
// A low button has room for one line: the name, and at the right whatever goes with it.
type Worded = { readonly ink: string; readonly edge: string };
const paintRow = (pen: Pen, { title, note, press }: Of<'card'>, [x, row, w]: readonly [number, number, number], start: number, { ink, edge }: Worded): void => {
  const room = w - start - 8 - (note === '' ? 0 : pen.width(note) + 6);
  pen.text(pen.short(title, room), x + start, row, ink, { room, edge });
  pen.text(note, x + w - 10, row, press === null ? ink : GOLD, { align: 'right', edge });
};
// The name of whoever plays, and what it leaves free for the face beside it.
export const BESIDE = 37;
const isPlayer = ({ cover }: Of<'card'>): boolean => typeof cover === 'object' && cover !== null && 'seat' in cover;
const paintPlayer = (pen: Pen, { title }: Of<'card'>, [x, y, w, h]: Box, { ink, ledge }: Pick<Skin, 'ink' | 'ledge'>): void => {
  pen.text(pen.short(title, w - BESIDE), x + 9, y + h / 2 - 3.5, ink, { room: w - BESIDE, edge: edgeOf({ ledge, ink }) });
};
// On a picture, whatever goes with the name stands under it. An animal that walks away does so to the right of its word.
const paintOver = (pen: Pen, card: Of<'card'>, [x, row, w, h]: Box, { ink, ledge }: Pick<Skin, 'ink' | 'ledge'>): void => {
  const { title, note, cover, press } = card;
  const high = Math.round(h / DOT);
  const start = typeof cover === 'string' ? startOf(cover, high) : 9;
  const edge = edgeOf({ ledge, ink });
  if (typeof cover === 'string' && start !== null && isLow(cover, high)) {
    paintRow(pen, card, [x, row, w], start, { ink, edge });
    return;
  }
  const [from, at] = start === null ? [x + w / 2, { align: 'middle', room: w - 16, edge } as const] : [x + start, { room: w - start - 6, edge }];
  const lines = note === '' ? [] : note.split('\n');
  const up = lines.length * 4;
  pen.text(title, from, row - up, ink, at);
  for (const [i, line] of lines.entries()) pen.text(line, from, row - up + 10 + i * 8, press === null ? ink : GOLD, { ...at, size: 0.85 });
};
export const MARGINS = 12; // what stays free beside the name of an area, left and right together
const paintName = (pen: Pen, card: Of<'card'>, [x, y, w, h]: Box, { ink, ledge }: Skin): void => {
  const sign = signOn(card);
  if (sign !== null) pen.icon(sign, x + w / 2 - 5, y + 3.5, sign === 'bone' ? GOLD : ink, 10);
  const { title, note, cover, pips: [full, all] } = card;
  const row = y + h / 2 - 3.5 - (all > 0 ? 4 : 0) + (sign === null ? 0 : 5);
  if (cover !== null) paintOver(pen, card, [x, row, w, h], { ink, ledge });
  else if (note === '') pen.text(title, x + w / 2, row, ink, { align: 'middle', room: w - MARGINS, edge: edgeOf({ ledge, ink }) });
  else {
    pen.text(title, x + 10, row, ink, { room: w - 26 - pen.width(note), edge: edgeOf({ ledge, ink }) });
    pen.text(note, x + w - 10, row, ink, { align: 'right', edge: edgeOf({ ledge, ink }) });
  }
  const from = x + w / 2 - (all * PITCH - 2) / 2;
  for (let k = 0; k < all; k++) pen.slab([from + k * PITCH, y + h - (sign === null ? 11 : 9), 7, 4], k < full ? GOLD : EMPTY, 2);
};
const skinOf = ({ move, place, cover, press, on }: Of<'card'>): Skin => {
  if (press === null) return STONE;
  if (on) return PICKED;
  if (move !== null) return MOVES[move];
  if (cover !== null) return coverSkin(cover);
  return place === null ? KINS.plain : AREAS[place];
};
export const paintCard = (pen: Pen, card: Of<'card'>, touch: Touch): void => {
  const look = skinOf(card);
  const { place, press, cover } = card;
  const shut = press === null;
  const face = paintPill(pen, card.box, look, shut ? 'none' : touch, (box) => {
    const scenery = place === null ? null : sceneryOf(place, shut, Math.round(box[3] / DOT));
    if (scenery !== null) pen.dots(scenery, box[0], box[1]);
    if (cover !== null) layCover(pen, cover, box, shut);
    if (card.move !== null) pen.dots(markOn(markFor(card.move, card.title), look, Math.round(box[3] / DOT)), box[0], box[1]);
  });
  if (card.move !== null) paintAttack(pen, card, face, look);
  else if (isPlayer(card)) paintPlayer(pen, card, face, look);
  else paintName(pen, card, face, look);
};

const paintMeter = (pen: Pen, full: number, [x, y, w, h]: Box, on: boolean): void => {
  const [low, fine] = on ? ['#b3203a', '#1f7a3d'] : ['#ff6b7d', '#6fdc92'];
  pen.slab([x, y, w, h], EMPTY, h / 2);
  pen.slab([x, y, w * full, h], full < 0.35 ? low : fine, h / 2);
};
// A name, and an eye in the dark for each one left (Nick's choice, 19d). On gold the eyes keep some dark around them.
const EYE = { w: 10, h: 7 };
const paintLeft = (pen: Pen, { title, on }: Of<'chip'>, [full, all]: Of<'card'>['pips'], [x, y, w, h]: Box, ink: string): void => {
  const from = x + w - 3 - all * EYE.w;
  const lid = on ? '#6b569c' : '#2a2048';
  pen.text(title, x + 6, y + h / 2 - 3.2, ink, { size: 0.9, room: from - x - 8 });
  if (on) pen.slab([from - 1.5, y + (h - EYE.h) / 2 - 1, all * EYE.w + 3, EYE.h + 2], INK, 4.5);
  for (let k = 0; k < all; k++) pen.dots(k < full ? pictureOf('eye open') : pictureOf('eye shut', undefined, () => lid, lid), from + k * EYE.w, y + (h - EYE.h) / 2);
};
// Name, and what goes with it on a line of its own.
const paintLines = (pen: Pen, { title, note, meter, stars }: Of<'chip'>, [x, y, w, h]: Box, ink: string): void => {
  const middle = x + w / 2;
  pen.text(title, middle, y + (note === '' ? h / 2 - 3.5 - (meter < 0 ? 0 : 1.6) : 3.4), ink, { align: 'middle', room: w - 10 });
  pen.text(note, middle, y + 10.6, ink, { align: 'middle', room: w - 10, size: 0.88 });
  layStars(pen, stars, x + w - 6 - widthOf(stars.length), y + h / 2 - 3);
};
const PRICEY = '#ff9aa5';
const EFFECT = { size: 0.79, room: 78, step: 7 };
const paintPrice = (pen: Pen, price: string, [x, y]: readonly [number, number], shut: boolean): void => {
  const wide = pen.width(price, { size: 0.85 }) + 10;
  pen.slab([x, y, wide, 10], INK, 5);
  pen.text(price, x + wide / 2, y + 1.5, shut ? PRICEY : GOLD, { size: 0.85, align: 'middle' });
};
// A mutation: your animal wearing it, then where it grows, what it does and what it costs (Nick's choice, K).
const paintGene = (pen: Pen, { title, note, price, press, box }: Of<'chip'>, gene: Gene, touch: Touch): void => {
  const shut = press === null;
  const look = shut ? STONE : growthOf(gene.id);
  const [x, y] = paintPill(pen, box, look, shut ? 'none' : touch, ([left, top, w, h]) => { pen.picture(portraitOf(gene, shut), [left + w - 56, top, 56, h]); });
  const soft = { edge: edgeOf(look) };
  const lines = linesIn(note, EFFECT.room, (words) => pen.width(words, { size: EFFECT.size }));
  const top = y + (lines.length > 1 ? 4.4 : 7.6);
  pen.text(title, x + 8, top, look.ink, { size: 0.95, room: 78, ...soft });
  for (const [i, line] of lines.entries()) pen.text(line, x + 8, top + 8.6 + i * EFFECT.step, look.ink, { size: EFFECT.size, room: EFFECT.room, raw: i > 0, ...soft });
  if (price !== '') paintPrice(pen, price, [x + 8, top + 10.4 + lines.length * EFFECT.step], shut);
};
// Mending: the part that is hurt, what it costs, and how much of it is left.
const paintWound = (pen: Pen, { title, note, meter, press, box }: Of<'chip'>, wound: Wound, touch: Touch): void => {
  const shut = press === null;
  const look = shut ? STONE : GROWTHS[wound.part];
  const [x, y, , h] = paintPill(pen, box, look, shut ? 'none' : touch, ([left, top]) => { pen.dots(shut ? pictureOf('mend', undefined, dull, 'shut') : pictureOf('mend'), left, top); });
  pen.text(title, x + 8, y + 3.6, look.ink, { room: 76, edge: edgeOf(look) });
  paintPrice(pen, note, [x + 7, y + 12.6], shut);
  paintMeter(pen, meter, [x + 8, y + h - 5, 34, 2], false);
};
// Little crosses at both ends of the heal button, and none behind its words.
const layHeal = (pen: Pen, [x, y, w, h]: Box, shut: boolean): void => {
  for (const left of [x, x + w / 2]) layCover(pen, 'heal', [left, y, w / 2, h], shut);
  const [face] = coloursOf('heal');
  pen.rect(x + 14, y, w - 28, h, shut ? dull(face) : face);
};
// What lies on the face of a plain button, if anything does.
const underlay = (pen: Pen, { kin, press }: Of<'chip'>): ((box: Box) => void) | undefined =>
  (kin === 'heal' ? (box) => { layHeal(pen, box, press === null); } : undefined);
const plainSkin = ({ press, on }: Of<'chip'>, kin: 'plain' | 'heal' | 'buy' | 'go'): Skin => {
  if (on) return PICKED;
  if (kin === 'buy' || kin === 'go') return press === null ? STONE : KINS.plain;
  return press === null ? SHUT[kin] : KINS[kin];
};
// Its name, and a second line or how much of it is left.
const paintWords = (pen: Pen, chip: Of<'chip'>, face: Box, ink: string): void => {
  if (chip.left === null) paintLines(pen, chip, face, ink);
  else paintLeft(pen, chip, chip.left, face, ink);
};
const paintPlain = (pen: Pen, chip: Of<'chip'>, touch: Touch): void => {
  const { box, icon, meter, press, on, kin } = chip;
  if (kin === 'label') {
    paintLabel(pen, chip);
    return;
  }
  if (hasOwn(kin)) {
    const [face, { ink }] = paintOwn(pen, chip, kin, touch);
    if (LOOKS[kin].mute !== true) paintWords(pen, chip, face, ink);
    return;
  }
  const look = plainSkin(chip, kin);
  const face = paintPill(pen, box, look, press === null ? 'none' : touch, underlay(pen, chip));
  if (press?.kind === 'aim') {
    paintAim(pen, chip, press.part, face, look);
    return;
  }
  const [x, y, w, h] = face;
  if (icon !== null) pen.icon(icon, x + w / 2 - 6.5, y + h / 2 - 6.5, look.ink);
  paintWords(pen, chip, face, look.ink);
  if (meter >= 0) paintMeter(pen, meter, [x + 9, y + h - 3.6, w - 18, 1.8], on);
};
// An animal to choose: its home, and stone around it if there are none left.
const paintKind = (pen: Pen, { title, box, press, on, stars }: Of<'chip'>, origin: Origin, touch: Touch): void => {
  const look = press === null ? STONE : homeSkin(origin);
  const face = paintPill(pen, box, look, press === null ? 'none' : touch, (whole) => { if (press !== null) lay(pen, homeStrip(origin), whole); });
  const [x, y, w, h] = face;
  if (origin.extinct) pen.inside(face, h / 2, () => { pen.picture(stoneRim(), face); });
  if (on) pen.ring([x, y, w, h], GOLD, h / 2, 3);
  if (on || origin.extinct) outline(pen, face, h / 2, press === null ? 'none' : touch);
  paintKindWords(pen, { title, stars }, origin, face, look);
};
const paintKindWords = (pen: Pen, { title, stars }: Pick<Of<'chip'>, 'title' | 'stars'>, origin: Origin, [x, y, w, h]: Box, look: Skin): void => {
  const from = origin.face === undefined ? 0 : FACE;
  if (origin.face !== undefined) pen.inside([x, y, w, h], h / 2, () => { pen.dots(faceOf(origin.face ?? 'dog'), x + 3, y + (h - FACE) / 2); });
  const middle = x + (w + from) / 2;
  pen.text(title, middle, y + h / 2 - (stars.length > 0 ? 7 : 3.5), look.ink, { align: 'middle', room: w - 14 - from, edge: edgeOf(look) });
  layStars(pen, stars, middle - widthOf(stars.length) / 2, y + h / 2 + 1.8);
};
const paintLeaving = (pen: Pen, { title, box, press }: Of<'chip'>, cover: Cover, touch: Touch): void => {
  const shut = press === null;
  const look = shut ? STONE : coverSkin(cover);
  const [x, y, , h] = paintPill(pen, box, look, shut ? 'none' : touch, (whole) => { layCover(pen, cover, whole, shut); });
  pen.text(title, x + 8, y + h / 2 - 3.5, look.ink, { edge: edgeOf(look) });
};
// A low button of the lab: its picture at both ends, and the name between them.
const paintSlim = (pen: Pen, { title, box, press }: Of<'chip'>, cover: Cover, touch: Touch): void => {
  const shut = press === null;
  const look = shut ? STONE : coverSkin(cover);
  const [x, y, w, h] = paintPill(pen, box, look, shut ? 'none' : touch, (whole) => { layCover(pen, cover, whole, shut); });
  const size = h < 14 ? 0.8 : 1; // the lowest ones have room for small letters only
  pen.text(title, x + w / 2, y + h / 2 - 3.5 * size, look.ink, { size, align: 'middle', room: w - 12, edge: edgeOf(look) });
};
export const paintChip = (pen: Pen, chip: Of<'chip'>, touch: Touch): void => {
  if (chip.seat !== null) paintSeat(pen, chip, chip.seat, touch);
  else if (chip.gene !== null) paintGene(pen, chip, chip.gene, touch);
  else if (chip.wound !== null) paintWound(pen, chip, chip.wound, touch);
  else if (chip.origin !== null) paintKind(pen, chip, chip.origin, touch);
  else if (chip.cover === null) paintPlain(pen, chip, touch);
  else (typeof chip.cover === 'string' ? paintSlim : paintLeaving)(pen, chip, chip.cover, touch);
};
