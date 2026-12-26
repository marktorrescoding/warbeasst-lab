import { CREAM, GOLD, INK } from './brush.ts';
import { Pen } from './pen.ts';

// Fingers are bigger than the pictures of the buttons.
export type Box = readonly [x: number, y: number, w: number, h: number];
const overlap = ([ax, ay, aw, ah]: Box, [bx, by, bw, bh]: Box): boolean => ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;
const inside = ([x, y, w, h]: Box, [left, top, wide, tall]: Box): boolean => x >= left && y >= top && x + w <= left + wide && y + h <= top + tall;

// One pixel more on one side, for a box that is still too small that way.
const SIDES: readonly ((box: Box, least: number) => Box)[] = [
  ([x, y, w, h], least) => [w < least ? x - 1 : x, y, w < least ? w + 1 : w, h],
  ([x, y, w, h], least) => [x, y, w < least ? w + 1 : w, h],
  ([x, y, w, h], least) => [x, h < least ? y - 1 : y, w, h < least ? h + 1 : h],
  ([x, y, w, h], least) => [x, y, w, h < least ? h + 1 : h],
];

// Every small button grows into the empty space around it, a little at a time so that neighbours share, until it is big enough or has no room left. A button that lies on a bigger one, as on a page where a tap anywhere turns it, grows over that one.
export const spread = (boxes: readonly Box[], least: number, room: Box): Box[] => {
  const grown = [...boxes];
  const under = boxes.map((box) => boxes.map((other) => inside(box, other) && !inside(other, box))); // which ones each lies on
  const steps = Array.from({ length: Math.ceil(least) }, () => SIDES).flat();
  for (const step of steps)
    for (const [i, box] of grown.entries()) {
      const next = step(box, least);
      if (inside(next, room) && !grown.some((other, j) => j !== i && under[i]?.[j] !== true && overlap(next, other))) grown[i] = next;
    }
  return grown;
};

const phone = (pen: Pen, [x, y, w, h]: Box, colour: string): void => {
  pen.slab([x, y, w, h], colour, 4);
  pen.slab([x + 2, y + 2, w - 4, h - 4], INK, 2);
};
// Shown under the game on a phone held upright. It can be ignored.
export const paintTurn = (canvas: HTMLCanvasElement): void => {
  const pen = new Pen(canvas, 104, 50);
  pen.fit(4);
  pen.slab([0, 0, 104, 50], INK, 8); // it stands on the place, like everything else
  phone(pen, [16, 2, 16, 28], '#7a6892');
  phone(pen, [60, 14, 28, 16], GOLD);
  pen.rect(38, 21, 12, 2, CREAM);
  for (let k = 0; k < 4; k++) pen.rect(50 + k, 18 + k, 1, 8 - k * 2, CREAM);
  pen.text('turn sideways', 52, 38, CREAM, { align: 'middle' });
};
