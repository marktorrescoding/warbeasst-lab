import { howtoCard, howtoPage } from './howto.ts';
import { cards, FIELD_BOX } from './page.ts';
import type { CardText, Desk, Page, Showing } from './page.ts';
import { NOBODY } from './seating.ts';
import type { Widget } from './widgets.ts';

// The settings, from the gear in the corner: sound, music, who is playing, and starting over. Whatever cannot be undone asks first.
type Asked = Exclude<Desk, 'shut' | 'record'>;
type Question = { readonly alt: string; readonly words: string; readonly list: readonly CardText[] };
// Also true on the start page and after a win, where no life is going on: then the latest life is the one before.
const OVER = 'if you are in a life now, it ends. You keep your achievements, your stars and the animals you beat in your latest life. Your last body is gone';
export const NAMELESS = 'type a name first';
const STAY = 'to the settings, nothing changes';
const back = (to: Desk, hint = ''): CardText => ({ icon: 'back', title: 'back', press: { kind: 'desk', to }, hint });

const settings = ({ quiet = { sound: false, music: false }, player = '', seats = {} }: Showing): Question => ({ alt: 'settings', words: '', list: [
  { icon: 'sound', cover: quiet.sound ? 'sound off' : 'sound', title: 'sound', note: quiet.sound ? 'off' : 'on', press: { kind: 'sound' } },
  { icon: 'music', cover: quiet.music ? 'music off' : 'music', title: 'music', note: quiet.music ? 'off' : 'on', press: { kind: 'music' } },
  { icon: 'paw', cover: { seat: seats[player] ?? NOBODY }, title: player, press: { kind: 'who' }, hint: 'switch player' },
  { icon: 'pencil', cover: 'rename', title: 'rename', press: { kind: 'desk', to: 'rename' }, hint: 'a new name, the same game' },
  { icon: 'bin', cover: 'delete', title: 'delete', press: { kind: 'desk', to: 'forget' }, hint: 'delete this player' },
  { icon: 'again', cover: 'restart', title: 'restart', press: { kind: 'desk', to: 'sure' }, hint: 'start a new life' },
  { ...howtoCard, cover: 'howto' },
  { icon: 'trophy', cover: 'credits', title: 'credits', press: { kind: 'credits' }, hint: 'who made what' },
  back('shut'),
] });
// Why this cannot be the new name, or nothing.
const whyNot = (typed: string, player: string, names: readonly string[]): string => {
  if (typed === '') return NAMELESS;
  if (typed === player) return 'type a different name';
  return names.includes(typed) ? `${typed} already plays here` : '';
};
const renaming = ({ player = '', typed = '', names = [] }: Showing): Question => {
  const why = whyNot(typed, player, names);
  return { alt: 'type a new name', words: typed === '' || typed === player ? '' : why, list: [
    { icon: 'pencil', cover: 'rename', title: 'rename', press: why === '' ? { kind: 'rename' } : null, hint: why }, back('open'),
  ] };
};
const ask = (desk: Exclude<Asked, 'howto' | 'lab howto'>, showing: Showing): Question => {
  const { player = '' } = showing;
  switch (desk) {
    case 'open': return settings(showing);
    case 'rename': return renaming(showing);
    case 'sure': return { alt: `start over? ${OVER}`, words: OVER, list: [
      { icon: 'again', cover: 'restart', title: 'restart', press: { kind: 'restart' }, hint: 'pick an animal and begin again' }, back('open', STAY),
    ] };
    case 'forget': return { alt: `delete ${player}?`, words: `delete ${player}? Every animal, star, achievement and record goes too`, list: [
      { icon: 'bin', cover: 'delete', title: 'delete', press: { kind: 'forget' }, hint: 'there is no way back' }, back('open', STAY),
    ] };
  }
};

export const deskPage = (desk: Asked, showing: Showing, sheet: number): Page => {
  if (desk === 'howto' || desk === 'lab howto') return howtoPage(showing, sheet, desk === 'howto' ? 'game' : 'lab');
  const { alt, words, list } = ask(desk, showing);
  const { caption, typed = '', tick, home = 'farm' } = showing;
  const field: Widget = { kind: 'field', box: FIELD_BOX, words: typed, blink: tick % 12 < 7 };
  return {
    place: 'settings', step: 0, scene: home, zoom: 1, beasts: [], alt,
    widgets: [...cards(list), ...(desk === 'rename' ? [field] : []), { kind: 'words', x: 292, y: 230, words: caption === '' ? words : caption }],
  };
};
