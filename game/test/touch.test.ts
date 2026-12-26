import assert from 'node:assert/strict';
import { spread } from '../src/ui/touch.ts';
import type { Box } from '../src/ui/touch.ts';
import { check } from './arena.ts';

const ROOM: Box = [0, 0, 480, 270];
const right = ([x, , w]: Box): number => x + w;
const bottom = ([, y, , h]: Box): number => y + h;
const apart = (a: Box, b: Box): boolean => right(a) <= b[0] || right(b) <= a[0] || bottom(a) <= b[1] || bottom(b) <= a[1];

check('a small button with space around it grows to a finger, and a big one stays as it is', () => {
  const [small, big] = spread([[100, 100, 42, 16], [200, 100, 93, 60]], 33, ROOM);
  assert.ok(small !== undefined && small[2] === 42 && small[3] === 33);
  assert.ok(small[1] < 100 && bottom(small) > 116, 'it should grow both ways');
  assert.deepEqual(big, [200, 100, 93, 60]);
});
check('growing buttons always cover their picture, never each other, and never leave the screen', () => {
  const row: Box[] = [[110, 250, 62, 16], [175, 250, 34, 16], [298, 250, 42, 16], [342, 250, 42, 16], [342, 220, 20, 18], [300, 200, 18, 18]];
  const grown = spread(row, 40, ROOM);
  for (const [i, box] of grown.entries()) {
    const picture = row[i] ?? ROOM;
    assert.ok(box[0] <= picture[0] && box[1] <= picture[1] && right(box) >= right(picture) && bottom(box) >= bottom(picture), `${i}`);
    assert.ok(box[0] >= 0 && box[1] >= 0 && right(box) <= 480 && bottom(box) <= 270, `${i}`);
    for (const other of grown.slice(i + 1)) assert.ok(apart(box, other), `${i}`);
  }
});
check('a small button on top of one that fills the page grows over it, and still not over its neighbours', () => {
  const page = [0, 0, 480, 270] as const;
  const [whole, close, next] = spread([page, [446, 3, 24, 16], [440, 25, 30, 16]], 33, page);
  const [, last] = spread([page, [404, 250, 60, 17]], 33, [0, -11, 480, 292]); // and past the edge of the page, where the window is higher
  assert.equal(last?.[3], 33);
  assert.deepEqual(whole, page);
  assert.ok(close !== undefined && next !== undefined && close[2] >= 33 && next[2] >= 33);
  assert.ok(close[3] > 16 && close[1] + close[3] <= next[1]);
  assert.equal(next[3], 33);
});
