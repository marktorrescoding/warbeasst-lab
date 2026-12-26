import { CREAM, GOLD, makeCanvas } from './brush.ts';
import { DOT } from './dots.ts';
import type { Pen } from './pen.ts';

// The three stars an animal can win, in the game's own dots: gold for itself, mutated for an ordinary cross, rainbow for a special one.
export type StarKind = 'gold' | 'mutated' | 'rainbow';
export type Look = 'A' | 'B' | 'C'; // until one of each is chosen
const EDGE = '#1a1430';
const [W, H] = [19, 18];
const STAR = [
  '.......#.......',
  '......###......',
  '......###......',
  '.....#####.....',
  '###############',
  '.#############.',
  '..###########..',
  '...#########...',
  '...#########...',
  '..###########..',
  '..#####.#####..',
  '..###.....###..',
  '..#.........#..',
];
const PLUMP = [
  '......###......',
  '.....#####.....',
  '.....#####.....',
  '.#############.',
  '###############',
  '###############',
  '.#############.',
  '..###########..',
  '..###########..',
  '.#############.',
  '.#############.',
  '.#####...#####.',
  '..###.....###..',
];
type Dots = Map<string, string>; // "x y" to its colour
const put = (dots: Dots, x: number, y: number, colour: string): void => { dots.set(`${x} ${y}`, colour); };
type Shade = (x: number, y: number) => string;
const filled = (shape: readonly string[], shade: Shade): Dots => {
  const dots: Dots = new Map();
  for (const [y, line] of shape.entries()) for (const [x, dot] of Array.from(line).entries()) if (dot === '#') put(dots, x + 2, y + 2, shade(x, y));
  return dots;
};
// Cut like a gem: each arm has a light and a dark side, by where the light comes from.
const TURN = (Math.PI * 2) / 5;
const facet = (x: number, y: number): { readonly arm: number; readonly lit: number } => {
  const angle = Math.atan2(y - 7, x - 7) + Math.PI / 2;
  const arm = Math.round(angle / TURN);
  const side = angle - arm * TURN >= 0 ? 1 : -1;
  return { arm: (arm + 5) % 5, lit: Math.cos(arm * TURN - Math.PI / 2 + side * 0.95 + Math.PI * 0.72) };
};
const step = (tones: readonly string[], lit: number): string => tones[Math.max(0, Math.min(tones.length - 1, Math.floor(((lit + 1) / 2) * tones.length)))] ?? EDGE;
const cut = (tones: readonly string[]): Shade => (x, y) => step(tones, facet(x, y).lit);
const round = (tones: readonly string[]): Shade => (x, y) => step(tones, 1 - (x + y * 1.4) / 15);

const GOLDS = ['#a86a14', '#d99a26', '#ffd268', '#fff0b0'];
const GREENS = ['#2f6b2c', '#4f9a3c', '#86cf5a', '#c9f29a'];
const gold = (look: Look): Dots => {
  if (look === 'A') return filled(STAR, cut(GOLDS));
  if (look === 'B') return filled(PLUMP, round(GOLDS));
  const dots = filled(STAR, (x, y) => (y > 9 || x > 11 ? '#d99a26' : '#ffd268'));
  for (const [x, y] of [[7, 6], [6, 6], [5, 7], [8, 5]] as const) put(dots, x + 1, y + 1, '#fffbe6');
  return dots;
};
const drawn = (dots: Dots, x: number, y: number, art: readonly string[], inks: Readonly<Record<string, string>>): void => {
  for (const [j, line] of art.entries()) for (const [i, dot] of Array.from(line).entries()) if (dot === '_') dots.delete(`${x + i} ${y + j}`); else { const ink = inks[dot]; if (ink !== undefined) put(dots, x + i, y + j, ink); }
};
const FLESH = { r: '#c2384a', p: '#f08a8f', d: '#7c1f33', w: '#fff8ea', k: '#1a1430', y: '#ffd84a', g: '#4f9a3c', l: '#86cf5a', b: '#2f6b2c' };
const mutated = (look: Look, tick: number): Dots => {
  if (look === 'A') { // an eye grew in the middle
    const dots = filled(STAR, cut(GREENS));
    drawn(dots, 6, 6, ['.bbbbb.', 'bwwwwwb', tick % 24 < 22 ? 'bwykywb' : 'bbbbbbb', 'bwwwwpb', '.brrrb.'], FLESH);
    return dots;
  }
  if (look === 'B') { // one arm grew on, and curls
    const dots = filled(STAR, cut(GREENS));
    drawn(dots, 14, 0, ['.ll..', 'l.gl.', '...gl', '...gg', '..lgg', '.lgg.', 'llg..'], FLESH);
    drawn(dots, 4, 8, ['rp', 'dr'], FLESH);
    drawn(dots, 11, 10, ['p', 'r'], FLESH);
    return dots;
  }
  const dots = filled(PLUMP, round(GREENS)); // it grew a mouth
  drawn(dots, 5, 8, ['ddddddddd', 'dwrwrwrwd', 'drrrrrrrd', '.dwdwdwd.'], FLESH);
  drawn(dots, 6, 5, tick % 24 < 22 ? ['www', 'wkw', 'www'] : ['...', 'bbb', '...'], FLESH);
  drawn(dots, 11, 6, ['kk'], FLESH);
  return dots;
};
const RAINBOW = ['#ff5d6c', '#ff9d3c', '#ffe05a', '#63d471', '#4fb4ff', '#b07bff'];
const band = (at: number): string => RAINBOW[((Math.floor(at) % 6) + 6) % 6] ?? EDGE;
const ARMS = ['#ffe05a', '#63d471', '#4fb4ff', '#b07bff', '#ff5d6c'];
const DARKER = ['#e0a930', '#37a24f', '#2f86d6', '#8450d8', '#d63a55'];
const rainbow = (look: Look, tick: number): Dots => {
  if (look === 'A') return filled(STAR, (_, y) => band(y / 2.2));
  if (look === 'B') return filled(STAR, (x, y) => { const { arm, lit } = facet(x, y); return (lit > 0 ? ARMS : DARKER)[arm] ?? EDGE; });
  const dots = filled(STAR, (x, y) => band((x + y) / 2.6 - tick / 2)); // it moves
  for (const [x, y] of [[9, 4], [8, 6], [7, 7]] as const) put(dots, x, y, '#ffffff');
  return dots;
};

const KNOWN = new Map<string, HTMLCanvasElement>();
export const starPicture = (kind: StarKind, look: Look, tick = 0): HTMLCanvasElement => {
  const at = kind === 'gold' ? 0 : tick % 24;
  const key = `${kind} ${look} ${at}`;
  const known = KNOWN.get(key);
  if (known !== undefined) return known;
  const dots = { gold: () => gold(look), mutated: () => mutated(look, at), rainbow: () => rainbow(look, at) }[kind]();
  const canvas = makeCanvas(W, H);
  const context = canvas.getContext('2d');
  if (context !== null) {
    context.fillStyle = EDGE;
    for (const key2 of dots.keys()) { const [x = 0, y = 0] = key2.split(' ').map(Number); context.fillRect(x - 1, y, 3, 1); context.fillRect(x, y - 1, 1, 3); }
    for (const [spot, colour] of dots) { const [x = 0, y = 0] = spot.split(' ').map(Number); context.fillStyle = colour; context.fillRect(x, y, 1, 1); }
  }
  KNOWN.set(key, canvas);
  return canvas;
};

// A row of them beside a name, each a touch over the one before. Drawn from the left, around the middle line of the name.
const [WIDE, NEXT] = [W * DOT, 7.5];
export const widthOf = (stars: number): number => (stars === 0 ? 0 : WIDE + (stars - 1) * NEXT);
export type Chosen = Readonly<Record<StarKind, Look>>;
export const layStars = (pen: Pen, kinds: readonly StarKind[], look: Chosen, [x, middle]: readonly [number, number], tick = 0): void => {
  for (const [i, kind] of kinds.entries()) pen.dots(starPicture(kind, look[kind], tick), x + i * NEXT, middle - (H * DOT) / 2);
};

// The moment it is won: it falls beside the big word, lands, and throws sparks. Frames since the word landed, twelve a second.
export const GIVEN = { from: 5, lands: 9, end: 20 } as const;
export const paintGiven = (pen: Pen, picture: HTMLCanvasElement, [x, y]: readonly [number, number], t: number): void => {
  if (t < GIVEN.from) return;
  const size = t < GIVEN.lands ? 3 + (GIVEN.lands - t) * 1.5 : 3; // whole dots once it lies still
  const [w, h] = [picture.width * DOT * size, picture.height * DOT * size];
  const age = t - GIVEN.lands;
  if (age >= 0 && age < 8) for (let k = 0; k < 14; k++) {
    const [angle, far] = [(k / 14) * Math.PI * 2, 14 + age * (3 + (k % 3))];
    pen.rect(x + Math.cos(angle) * far, y + Math.sin(angle) * far + age * age * 0.2, 2, 2, k % 2 === 0 ? GOLD : CREAM);
  }
  pen.picture(picture, [Math.round((x - w / 2) * 2) / 2, Math.round((y - h / 2) * 2) / 2, w, h]);
};
