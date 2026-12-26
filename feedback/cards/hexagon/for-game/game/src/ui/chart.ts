import { statOf, titleOf } from '../rules/creature.ts';
import type { Fighter } from '../rules/fight.ts';
import { STATS } from '../rules/species.ts';
import type { Stat } from '../rules/species.ts';
import { CREAM, INK } from './brush.ts';
import type { Pen } from './pen.ts';
import type { Of, Widget } from './widgets.ts';

// An animal's six numbers as a shape, and two of them on top of each other to compare.
export type Rated = Pick<Fighter, 'creature'> & Partial<Pick<Fighter, 'mods'>>; // mods: what calls did to them in this fight
export const ring = (cx: number, cy: number, radius: (i: number) => number): (readonly [number, number])[] =>
  STATS.map((_, i) => [cx + Math.sin((i / 6) * Math.PI * 2) * radius(i), cy - Math.cos((i / 6) * Math.PI * 2) * radius(i)]);

export const trace = ({ context }: Pen, points: readonly (readonly [number, number])[], stroke: string, fill: string): void => {
  context.beginPath();
  for (const [x, y] of points) context.lineTo(x, y);
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  context.strokeStyle = stroke;
  context.lineWidth = 1;
  context.lineJoin = 'round';
  context.stroke();
};

// A line for each number, the outer edge is a 6. Whatever is higher ends just over it: the names of the stats begin there, and the number says the rest.
const STEP = 5.4; // for each point
export const EDGE = 6 * STEP;
export const FARTHEST = 6.4 * STEP;
type Line = readonly number[]; // the six stats, in their order
const far = (line: Line) => (i: number): number => Math.min(FARTHEST, Math.max(0, line[i] ?? 0) * STEP);
// born: without its mutations. grown: with them, as a fight begins. now: after what was done to it in this fight.
export const linesOf = ({ creature, mods }: Rated): { readonly born: Line; readonly grown: Line; readonly now: Line } => {
  const grown = STATS.map((name) => statOf(creature, name));
  return { born: STATS.map((name) => statOf({ ...creature, mutations: [] }, name)), grown, now: grown.map((value, i) => value + (mods?.[STATS[i] ?? 'health'] ?? 0)) };
};
export const cornersOf = (animal: Rated): number[] => STATS.map((_, i) => far(linesOf(animal).now)(i));

// Yours is green and the enemy's red, here and on the names above. A mutation has a color of its own, and so has a stat that was changed in this fight.
export const INKS = [['#8cf096', 'rgba(111,220,134,.5)'], ['#ff7a86', 'rgba(226,61,91,.4)']] as const;
const MUTATED = ['#e58cff', 'rgba(214,96,240,.75)'] as const;
const CHANGED = ['#6fc4ff', 'rgba(74,160,240,.75)'] as const;
type Ink = readonly [line: string, fill: string];
const CLEAR = 'rgba(0,0,0,0)';

const along = ({ context }: Pen, points: readonly (readonly [number, number])[]): void => {
  for (const [i, [x, y]] of points.entries()) if (i === 0) context.moveTo(x, y); else context.lineTo(x, y);
  context.closePath();
};
// What two lines share is in the color of the animal. What only one of them has is in the other color.
const paintShape = (pen: Pen, [x, y]: readonly [number, number], [from, to]: readonly [Line, Line], [own, other]: readonly [Ink, Ink]): void => {
  const { context } = pen;
  const both = from.map((value, i) => Math.min(value, to[i] ?? value));
  const most = from.map((value, i) => Math.max(value, to[i] ?? value));
  const shape = (line: Line): (readonly [number, number])[] => ring(x, y, far(line));
  if (from.some((value, i) => value !== to[i])) {
    context.beginPath();
    along(pen, shape(most));
    along(pen, shape(both));
    context.fillStyle = other[1];
    context.fill('evenodd');
    trace(pen, shape(to), other[0], CLEAR);
  }
  trace(pen, shape(both), CLEAR, own[1]);
  trace(pen, shape(from), own[0], CLEAR);
};
// Whose shape is whose: each name in its own corner, in the color of its shape.
const paintRivals = (pen: Pen, [mine, theirs]: readonly Rated[], x: number, y: number): void => {
  if (mine === undefined || theirs === undefined) return;
  pen.text(titleOf(mine.creature), x - 84, y - 39.5, INKS[0][0], { room: 54 });
  pen.text(titleOf(theirs.creature), x + 84, y - 39.5, INKS[1][0], { room: 54, align: 'right' });
};
const tidy = (value: number): number => Math.round(value * 10) / 10;
const shownOf = ({ creature }: Rated, name: Stat): number => tidy(statOf(creature, name));
export const LABELS = [[0, -40.5, 'middle'], [35, -23, 'left'], [35, 11, 'left'], [0, 34.5, 'middle'], [-35, 11, 'right'], [-35, -23, 'right']] as const;
const SMALL = 0.85;
// A name and its number, and beside it what changed: "+2" from a mutation at home, and in a fight what is left of it.
const paintLabel = (pen: Pen, words: readonly (readonly [text: string, ink: string])[], [x, y, align]: readonly [number, number, 'left' | 'middle' | 'right']): void => {
  const wide = words.reduce((sum, [text]) => sum + pen.width(text, { size: SMALL }), 0) + (words.length - 1) * 3;
  let left = x - { left: 0, middle: wide / 2, right: wide }[align];
  for (const [text, ink] of words) {
    pen.text(text, left, y, ink, { size: SMALL });
    left += pen.width(text, { size: SMALL }) + 3;
  }
};
const signed = (value: number): string => (value > 0 ? `+${value}` : String(value));
const changeAt = ({ born, grown, now }: ReturnType<typeof linesOf>, i: number, inFight: boolean): readonly [string, string][] => {
  const [first = 0, start = 0, last = 0] = [born[i], grown[i], now[i]];
  if (inFight) return last === start ? [] : [[String(tidy(Math.max(0, last))), CHANGED[0]]];
  return start === first ? [] : [[signed(tidy(start - first)), MUTATED[0]]];
};
const paintLabels = (pen: Pen, yours: Rated, [x, y]: readonly [number, number], inFight: boolean): void => {
  const lines = linesOf(yours);
  for (const [i, name] of STATS.entries()) {
    const [dx, dy, align] = LABELS[i] ?? LABELS[0];
    const value = String(tidy((inFight ? lines.grown : lines.born)[i] ?? 0));
    paintLabel(pen, [[name, CREAM], [value, INKS[0][0]], ...changeAt(lines, i, inFight)], [x + dx, y + dy, align]);
  }
};
export const paintChart = (pen: Pen, { x, y, animals }: Of<'chart'>): void => {
  const inFight = animals.length > 1;
  pen.slab([x - 90, y - 43, 180, 87], INK, 8);
  pen.ring([x - 90, y - 43, 180, 87], '#5a7f92', 8, 1);
  paintRivals(pen, animals, x, y);
  for (const each of [1, 2, 3, 4, 5, 6]) trace(pen, ring(x, y, () => each * STEP), each === 6 ? '#5a7390' : '#2c3b50', CLEAR);
  for (const [i, animal] of [...animals.entries()].toReversed()) { // yours lies on top
    const { born, grown, now } = linesOf(animal);
    paintShape(pen, [x, y], inFight ? [grown, now] : [born, grown], [INKS[i % 2] ?? INKS[0], inFight ? CHANGED : MUTATED]);
  }
  const [yours] = animals;
  if (yours !== undefined) paintLabels(pen, yours, [x, y], inFight);
};

// One animal's hexagon, and what each number is for when you point at its name.
export const MEANS: Readonly<Record<Stat, string>> = {
  health: 'how much it can take', attack: 'how hard it hits', defense: 'how well it takes a hit',
  speed: 'who goes first', dodge: 'how often blows miss it', senses: 'how often it hits, and critical hits',
};
export const chartAt = (x: number, y: number, { creature }: Rated): Widget[] => [
  { kind: 'chart', x, y, animals: [{ creature }] },
  ...STATS.map((name, i): Widget => {
    const [dx, dy, align] = LABELS[i] ?? LABELS[0];
    return { kind: 'spot', box: [x + dx - { left: 3, middle: 28, right: 53 }[align], y + dy - 2, 56, 11], label: `${name} ${shownOf({ creature }, name)}`, hint: MEANS[name], press: null, on: false };
  }),
];
