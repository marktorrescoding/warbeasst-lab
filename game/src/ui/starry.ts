import type { Pen } from './pen.ts';
import type { Star } from './stars.ts';

// The stars beside a name. Stand-ins until Nick has chosen the drawings (feedback/cards/stars): each has a shape of its own, so that they differ without their colours too.
const PLAIN = ['.....#.....', '....###....', '....###....', '###########', '.#########.', '..#######..', '..#######..', '.####.####.', '.##.....##.'];
const CROOKED = ['..#....#...', '..##..##...', '...####....', '##########.', '.##########', '..########.', '.########..', '####..####.', '#......###.'];
const BANDS = ['#ff6b7d', '#ff9f5a', '#ffd268', '#ffd268', '#8fdc8a', '#6fdc92', '#7fb8ff', '#7fb8ff', '#c79bff'];
const LOOKS: Readonly<Record<Star, { readonly shape: readonly string[]; readonly ink: (x: number, y: number) => string }>> = {
  gold: { shape: PLAIN, ink: (_, y) => (y < 4 ? '#fff0b0' : '#ffd268') },
  mutated: { shape: CROOKED, ink: (x) => (x < 5 ? '#c79bff' : '#8fdc8a') },
  rainbow: { shape: PLAIN, ink: (_, y) => BANDS[y] ?? '#ffffff' },
};
const EDGE = '#1a1430';
const DOT = 0.5; // of a step
const [WIDE, GAP] = [6.5, 1];
export const widthOf = (count: number): number => (count === 0 ? 0 : count * WIDE + (count - 1) * GAP);
// x is where the first begins, y the top.
export const layStars = (pen: Pen, stars: readonly Star[], x: number, y: number): void => {
  for (const [i, star] of stars.entries()) {
    const { shape, ink } = LOOKS[star];
    const dots = shape.flatMap((line, j) => Array.from(line, (dot, k) => [k, j, dot] as const)).filter(([, , dot]) => dot === '#');
    const left = x + i * (WIDE + GAP) + DOT;
    for (const [k, j] of dots) pen.rect(left + (k - 1) * DOT, y + j * DOT, DOT * 3, DOT * 3, EDGE);
    for (const [k, j] of dots) pen.rect(left + k * DOT, y + (j + 1) * DOT, DOT, DOT, ink(k, j));
  }
};
