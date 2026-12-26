import { dull, pictureOf } from './dots.ts';
import type { PictureId } from './dots.ts';

// The pictures on the buttons that are not attacks or areas (Nick's choices, rounds four to six). `from`: where the name starts, if something else stands in the middle.
// low: the drawing for a button in a long list, where the name starts at LOW.from, or at `start`. slim: the one for the lab, with the name in the middle.
type Look = { readonly colours: readonly [face: string, ledge: string]; readonly art: PictureId; readonly from?: number; readonly low?: PictureId; readonly start?: number; readonly slim?: PictureId };
const SLIM = 32;
const LOW = { high: 48, from: 36 } as const; // on a button this low a tall drawing would be cut in half
const COVERS = {
  begin: { colours: ['#c2701f', '#74390a'], art: 'begin', slim: 'low begin' }, union: { colours: ['#3a2f6e', '#1f1844'], art: 'union', slim: 'low union' },
  brags: { colours: ['#8a5f16', '#513506'], art: 'brags', slim: 'low brags' }, record: { colours: ['#4c5468', '#292e3c'], art: 'record', slim: 'low record' },
  play: { colours: ['#3f93b8', '#1c5230'], art: 'play', from: 16 }, howto: { colours: ['#2f4f4a', '#1a2e2c'], art: 'howto', low: 'plain howto', slim: 'low howto' },
  lick: { colours: ['#1f6e46', '#103f27'], art: 'lick', from: 9 }, feast: { colours: ['#8f2f2a', '#521512'], art: 'feast' }, stalk: { colours: ['#1a3a1c', '#173316'], art: 'stalk' },
  back: { colours: ['#4a5a6e', '#28323f'], art: 'back', from: 50, low: 'plain back' }, heal: { colours: ['#1f6e46', '#103f27'], art: 'heal' },
  // only ever in the list of the settings
  sound: { colours: ['#1f6b6e', '#0f3f42'], art: 'plain sound', low: 'plain sound' }, 'sound off': { colours: ['#1b4448', '#0f2a2d'], art: 'plain sound off', low: 'plain sound off' },
  music: { colours: ['#3579a6', '#1b4566'], art: 'plain music', low: 'plain music' }, 'music off': { colours: ['#2a3f58', '#172638'], art: 'plain music off', low: 'plain music off' },
  credits: { colours: ['#a2603a', '#5a2f18'], art: 'plain credits', low: 'plain credits' },
  // in that list, and large on the page that asks if you are sure
  rename: { colours: ['#5f5342', '#332b20'], art: 'plain rename tall', from: 38, low: 'plain rename' }, delete: { colours: ['#641c1f', '#22080a'], art: 'plain delete tall', from: 36, low: 'plain delete' },
  restart: { colours: ['#a8566a', '#5e2838'], art: 'plain restart tall', from: 38, low: 'plain restart' },
  senses: { colours: ['#2b5f63', '#153538'], art: 'plain senses tall', from: 38 }, more: { colours: ['#8a5f16', '#513506'], art: 'plain more' }, skip: { colours: ['#4b7280', '#28414b'], art: 'plain skip', from: 12 },
} as const satisfies Record<string, Look>;
export type CoverId = keyof typeof COVERS;
export const COVER_IDS = ['begin', 'union', 'brags', 'record', 'play', 'howto', 'lick', 'feast', 'stalk', 'back', 'heal', 'sound', 'sound off', 'music', 'music off', 'credits', 'rename', 'delete', 'restart', 'senses', 'more', 'skip'] as const satisfies readonly CoverId[];
const lookOf = (id: CoverId): Look => COVERS[id];
export const coloursOf = (id: CoverId): readonly [string, string] => lookOf(id).colours;
export const isLow = (id: CoverId, high: number): boolean => high > SLIM && lookOf(id).low !== undefined && high <= LOW.high;
export const artOf = (id: CoverId, high: number): PictureId => {
  const { art, low, slim } = lookOf(id);
  if (slim !== undefined && high <= SLIM) return slim;
  return low !== undefined && high <= LOW.high ? low : art;
};
export const startOf = (id: CoverId, high: number): number | null => {
  const { from, start } = lookOf(id);
  return isLow(id, high) ? start ?? LOW.from : from ?? null;
};

export const coverOf = (id: CoverId, high: number, shut: boolean): HTMLCanvasElement => (shut ? pictureOf(artOf(id, high), high, dull, 'shut') : pictureOf(artOf(id, high), high));
