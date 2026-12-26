import { DOT } from '../src/ui/dots.ts';
import { Pen } from '../src/ui/pen.ts';

// A pen that draws nothing and remembers what it was asked for: pictures and words by where they went, boxes and words by their colour.
type Laid = { readonly from: number; readonly to: number };
export class Recorder extends Pen {
  readonly laid: Laid[] = [];
  readonly boxes: string[] = [];
  readonly said: { readonly words: string; readonly colour: string }[] = [];
  override dots(image: HTMLCanvasElement, x: number): void { this.laid.push({ from: x, to: x + image.width * DOT }); }
  override slab(_: readonly [number, number, number, number], colour: string): void { this.boxes.push(colour); }
  override text(...[words, x, y, colour, style]: Parameters<Pen['text']>): void {
    if (words !== '') this.said.push({ words, colour });
    super.text(words, x, y, colour, style);
  }
}
const nothing = (): void => undefined;
const context = { save: nothing, restore: nothing, clip: nothing, beginPath: nothing, moveTo: nothing, lineTo: nothing, closePath: nothing, fill: nothing, stroke: nothing, fillRect: nothing, translate: nothing, scale: nothing, drawImage: nothing, putImageData: nothing };
export const recorder = (): Recorder => {
  Object.assign(globalThis, { Path2D: Object, ImageData: Object, document: { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => context }) } });
  return new Recorder(document.createElement('canvas'), 480, 270);
};
