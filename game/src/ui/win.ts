import { born, titleOf } from '../rules/creature.ts';
import type { Creature } from '../rules/creature.ts';
import type { Game } from '../rules/game.ts';
import { mutation } from '../rules/moves.ts';
import type { MutationId } from '../rules/moves.ts';
import { area, AREA_IDS } from '../rules/species.ts';
import type { AreaId } from '../rules/species.ts';
import type { TrackId } from '../sound/tracks.ts';
import { voiceOf } from '../sound/voices.ts';
import type { Cue } from '../sound/voices.ts';
import { geneOf, reachOf } from '../art/animal.ts';
import type { Beast } from './beast.ts';
import { GOLD, INK, STAGE } from './brush.ts';
import type { Brush } from './brush.ts';
import { letterSpots } from './death.ts';
import { lengthOf, motionOf } from './motions.ts';
import { act, asItIs, cards, FIELDWIDE, resting, whereabouts } from './page.ts';
import type { At, Page, Showing } from './page.ts';
import type { Pen } from './pen.ts';
import { poseFor } from './motion.ts';
import type { PlaceId } from '../places/places.ts';
import { WORLD } from '../places/plot.ts';
import { layStars, widthOf } from './starry.ts';
import { given, starsFor } from './stars.ts';

// You beat everything: the death screen turned round. The place goes dark, twelve drum beats bring back the bosses, and then your animal calls the daylight in.
const WORD = 'Apex';
const DUSK = { from: 6, length: 4 }; // nothing at all until then
const BEATS = [12, 17, 22, 26, 30, 34, 37, 40, 43, 45, 47, 49]; // frames, quicker and quicker
const CALL = 56;
const SLAM = CALL + 4; // when the word lands and the light comes back
const DROP = 2; // frames the word takes to fall
const PAUSE = 5; // before Again can be pressed, so a press that skips does not press it too

export type Win = { readonly scene: At<'won'>; readonly where: Pick<Page, 'place' | 'scene' | 'step'>; readonly track: TrackId | null; readonly frame: number };
export const winOf = (before: Game, after: Game): Win | null => {
  if (before.scene.at !== 'fight' || after.scene.at !== 'won') return null;
  return { scene: after.scene, where: whereabouts(before.scene), track: `mutated ${before.scene.hunt.area}`, frame: 0 };
};

// Coming back to a win later, nobody remembers where it was: it is shown at home, all said and done.
export const wonAt = (scene: Win['scene'], home: PlaceId): Win => ({ scene, where: { place: 'won', scene: home, step: 4 }, track: null, frame: endOf({ scene }) + PAUSE });

const callOf = ({ creature }: Win['scene']['self']) => motionOf(creature, 'call');
const endOf = ({ scene }: Pick<Win, 'scene'>): number => CALL + lengthOf(callOf(scene.self));
export const isSettled = (win: Win): boolean => win.frame >= endOf(win);
export const settled = (win: Win): Win => ({ ...win, frame: Math.max(win.frame, endOf(win)) });

type Moment = { readonly dark: number; readonly lit: number; readonly shape: number | null; readonly word: number }; // word: frames since it landed, below zero while it falls
export const momentOf = (frame: number): Moment => {
  const lit = BEATS.filter((beat) => beat <= frame).length;
  const last = BEATS[lit - 1];
  const dark = frame >= SLAM ? 0 : Math.min(1, Math.max(0, (frame - DUSK.from) / DUSK.length));
  return { dark, lit, shape: last !== undefined && frame - last < 3 && frame < CALL ? lit - 1 : null, word: frame - SLAM };
};

// Its own voice, as deep as a real one can go.
export const noiseAt = ({ scene, frame }: Win): Cue[] => {
  if (BEATS.includes(frame)) return [{ voice: 'beat', pitch: 1 }];
  if (frame === CALL) return [{ ...voiceOf(scene.self.creature), pitch: 0.5 }];
  return frame === SLAM ? [{ voice: 'beat', pitch: 0.7 }, { voice: 'apex', pitch: 1 }] : [];
};

// ---------- what you see ----------
const GROWN: readonly MutationId[] = ['spines', 'club']; // what shows best in the dark
// The six bosses of the first round, then the six mutants of the second.
export const bossAt = (index: number, { bosses }: Win['scene']): Creature | null => {
  const genome = bosses[index];
  return genome === undefined ? null : born(genome, 0, index < AREA_IDS.length ? [] : [...GROWN]);
};
// Where each boss was beaten: every boss has the body of its area's extinct animal.
export const placesOf = ({ bosses }: Win['scene']): AreaId[] => bosses.flatMap(({ body }) => AREA_IDS.filter((id) => area(id).boss === body));
const SHADOW = { colour: [6, 6, 14], amount: 1 } as const;
const shapeOf = (index: number, scene: Win['scene'], tick: number): Beast[] => {
  const creature = bossAt(index, scene);
  if (creature === null) return [];
  const { front, back } = reachOf(geneOf(creature));
  return [{ x: Math.round(WORLD.middle + 34 + (front - back) / 2), flip: true, creature, broken: [], growth: 1, lunge: 0, stage: poseFor({ kind: 'waiting' }, 1, tick, 0), flash: false, mark: null, glint: false, down: false, moods: [], shade: SHADOW }];
};

const said = ({ creature }: Win['scene']['self']): string => `your ${titleOf(creature)} beat everything`;
const grownOn = ({ creature }: Win['scene']['self']): string => creature.mutations.map((id) => mutation(id).name).join(' - ');
export const winPage = (win: Win, showing: Showing): Page => {
  const { scene: { self }, frame, where } = win;
  const { shape, word } = momentOf(frame);
  const over = isSettled(win);
  const doing = frame >= CALL && !over ? { kind: 'acting', motion: callOf(self), t: frame - CALL } as const : { kind: 'waiting' } as const;
  const { zoom, beasts } = resting(asItIs(self), FIELDWIDE, { ...showing, doing: { you: doing, foe: doing } });
  return {
    ...where, zoom, beasts: [...(shape === null ? [] : shapeOf(shape, win.scene, showing.tick)), ...beasts],
    alt: word < 0 ? 'the last one is down' : [WORD, said(self), grownOn(self), given(self.creature.genome)].filter((words) => words !== '').join('. '),
    widgets: over
      ? [...cards([{ icon: 'again', cover: 'restart', title: 'again', press: frame < endOf(win) + PAUSE ? null : act({ do: 'again' }) }, ...showing.also ?? []]), { kind: 'words', x: 292, y: 24, words: showing.caption }]
      : [{ kind: 'spot', box: [0, 0, STAGE.w, STAGE.h], label: 'go on', hint: '', press: { kind: 'skip' }, on: false }],
  };
};

// The place sinks into blue-black before the animals are painted, so yours keeps its colours. When the light comes back it comes all at once.
export const paintNight = ({ context }: Brush, frame: number): void => {
  const { dark, word } = momentOf(frame);
  const { canvas } = context;
  const glare = word >= 0 && word < 3 ? 0.7 - word * 0.25 : 0;
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  for (const [alpha, how, colour] of [[dark, 'saturation', '#808080'], [dark, 'multiply', '#2c3560'], [glare, 'source-over', '#fff3cf']] as const) {
    Object.assign(context, { globalAlpha: alpha, globalCompositeOperation: how, fillStyle: colour });
    if (alpha > 0) context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.restore();
};

const SIZE = 4.4; // as big as Extinct, and in the same place
const NIGHT = '#0a0c1c';
const VIOLET = '#e3a6f0';
const PITCH = 24;
const paintIcons = (pen: Pen, lit: number, places: readonly AreaId[]): void => {
  for (const [i, id] of places.entries()) {
    const x = 292 + (i - 5.5) * PITCH;
    pen.slab([x - 9, 241, 18, 18], i < lit ? GOLD : '#3a3f60', 9);
    pen.slab([x - 8, 242, 16, 16], INK, 8);
    pen.icon(id, x - 5.5, 244.5, i < lit ? GOLD : '#3a3f60', 11);
  }
};
const paintWord = (pen: Pen, word: number): void => {
  if (word < -DROP) return;
  const size = word < 0 ? SIZE * (1 - word * 0.5) : SIZE; // it falls towards the picture and lands
  const letters = WORD.split('');
  const spots = letterSpots(letters.map((letter) => pen.width(letter, { size, raw: true })), 2);
  for (const [i, letter] of letters.entries()) pen.text(letter, spots[i] ?? 0, 68, GOLD, { size, raw: true, edge: INK });
};
export const paintWin = (pen: Pen, win: Win): void => {
  const { dark, lit, word } = momentOf(win.frame);
  const { context } = pen;
  const { self } = win.scene;
  context.save();
  context.globalAlpha = dark * 0.94;
  pen.flood(NIGHT, 14); // the strip along the top; the place itself goes dark by itself
  context.globalAlpha = word >= 0 ? 1 : dark;
  paintIcons(pen, lit, placesOf(win.scene));
  context.globalAlpha = 1;
  paintWord(pen, word);
  if (word >= 0) {
    const [words, stars] = [given(self.creature.genome), starsFor(self.creature.genome).slice(0, 1).map(({ star }) => star)];
    pen.text(words, 292, 46, '#fff3cf', { align: 'middle', room: 320, edge: INK });
    layStars(pen, stars, 292 - Math.min(320, pen.width(words)) / 2 - widthOf(1) - 3, 46);
    pen.text(said(self), 292, 219, '#fff3cf', { align: 'middle', room: 340, edge: INK });
    pen.text(grownOn(self), 292, 230, VIOLET, { align: 'middle', room: 340, edge: INK });
  }
  context.restore();
};
