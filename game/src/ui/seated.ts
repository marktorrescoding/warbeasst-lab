import { draw, geneOf, reachOf, SHEET } from '../art/animal.ts';
import type { Gone } from '../art/animal.ts';
import type { Creature } from '../rules/creature.ts';
import { CREAM, GOLD, makeCanvas } from './brush.ts';
import { DOT } from './dots.ts';
import { homeSkin, homeStrip } from './homes.ts';
import type { Pen } from './pen.ts';
import { AREAS, edgeOf, outline, paintPill } from './pill.ts';
import type { Box, Skin, Touch } from './pill.ts';
import { sceneryOf } from './scenery.ts';
import type { Of, Seated } from './widgets.ts';

// Who plays: the area they are in, and their animal's face looking at their name.
const FARM = { home: 'farm', extinct: false } as const;
export const seatSkin = ({ place }: Seated): Skin => (place === null ? homeSkin(FARM) : AREAS[place]);

const FACES = new Map<string, HTMLCanvasElement>();
const MOST = 60;
// The whole animal, turned around, one dot for each of its pixels.
const turned = (creature: Creature, gone: readonly Gone[]): HTMLCanvasElement => {
  const key = JSON.stringify([creature.genome, creature.mutations, creature.secret, gone]);
  const known = FACES.get(key);
  if (known !== undefined) return known;
  if (FACES.size > MOST) FACES.clear();
  const [canvas, ahead] = [makeCanvas(SHEET.w, SHEET.h), makeCanvas(SHEET.w, SHEET.h)];
  ahead.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(draw(geneOf(creature, gone), { tick: 10, flip: true })), SHEET.w, SHEET.h), 0, 0);
  const context = canvas.getContext('2d');
  context?.scale(-1, 1);
  context?.drawImage(ahead, -SHEET.w, 0);
  FACES.set(key, canvas);
  return canvas;
};
const EYE = { x: 27, y: 0.46 }; // from the right edge in steps, and how far down
const layFace = (pen: Pen, creature: Creature, [x, y, w, h]: Box, gone: readonly Gone[] = []): void => {
  const [ahead, up] = reachOf(geneOf(creature)).spots.eye; // from the middle of its feet
  pen.dots(turned(creature, gone), x + w - EYE.x - (SHEET.w - SHEET.x - ahead) * DOT, y + h * EYE.y - (SHEET.y - up) * DOT);
};
// The land goes on to the left as in a mirror, and the farm from barn to barn.
const layLand = (pen: Pen, place: Seated['place'], [x, y, w, h]: Box): void => {
  const land = place === null ? null : sceneryOf(place, false, Math.round(h / DOT));
  const picture = land ?? homeStrip(FARM);
  const [wide, top] = [picture.width * DOT, y + h - picture.height * DOT];
  for (let at = x + w - wide, k = 0; at > x - wide; at -= wide, k++) {
    if (land === null || k % 2 === 0) pen.dots(picture, at, top);
    else {
      pen.context.save();
      pen.context.translate(at + wide, top);
      pen.context.scale(-1, 1);
      pen.dots(picture, 0, 0);
      pen.context.restore();
    }
  }
};
// No animal yet: a paw print keeps its place.
const PAW = ['....##..##....', '...####.####..', '...####.####..', '##..##...##.##', '####.......###', '####.#####.###', '.##.#######.#.', '...#########..', '..###########.', '..###########.', '...####.####..'];
const DOTS = PAW.flatMap((line, j) => Array.from(line, (dot, i) => [i, j, dot] as const)).filter(([, , dot]) => dot === '#');
const layPaw = (pen: Pen, [x, y, w, h]: Box, shade: string): void => {
  for (const [ink, by] of [[shade, 1], [CREAM, 0]] as const) {
    for (const [i, j] of DOTS) pen.rect(x + w - 30 + i + by, y + h / 2 - 6 + j + by, 1, 1, ink);
  }
};
export const laySeat = (pen: Pen, seat: Seated, box: Box): void => {
  layLand(pen, seat.place, box);
  if (seat.creature === null) layPaw(pen, box, seatSkin(seat).ledge);
  else layFace(pen, seat.creature, box);
};
const FACE = 48; // what the face takes of the button; a long name gets smaller letters
export const paintSeat = (pen: Pen, { title, note, box, on }: Of<'chip'>, seat: Seated, touch: Touch): void => {
  const look = seatSkin(seat);
  const face = paintPill(pen, box, look, touch, (whole) => { laySeat(pen, seat, whole); });
  const [x, y, w, h] = face;
  if (on) {
    pen.ring(face, GOLD, 9, 3);
    outline(pen, face, 9, touch);
  }
  const line = { room: w - FACE - 10, edge: edgeOf(look) };
  pen.text(pen.short(title, line.room), x + 10, y + h / 2 - (note === '' ? 3.5 : 8), look.ink, line);
  if (note !== '') pen.text(note, x + 10, y + h / 2 + 1.5, look.ink, { ...line, size: 0.85 });
};
