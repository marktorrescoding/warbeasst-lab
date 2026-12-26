import { born } from '../rules/creature.ts';
import { creatureOf } from '../versus/champion.ts';
import type { Champion } from '../versus/champion.ts';
import type { Live, Rival, Said, Stable } from '../versus/wire.ts';
import { cards, chip, FIELD_BOX } from '../ui/page.ts';
import type { CardText, Page, Showing } from '../ui/page.ts';
import { homeland } from '../ui/seating.ts';
import type { Widget } from '../ui/widgets.ts';
import { calledOf } from './bout.ts';
import type { OnlineDeed } from './press.ts';

// Where players meet: your animals that beat the game, and everybody else's latest one.
export type Meeting = {
  readonly stable: Stable | null; readonly mine: Champion | null; // mine: the one you come with
  readonly live: Pick<Live, 'asked' | 'asking'> | null; readonly leaf: Readonly<Record<'mine' | 'rivals', number>>;
};
const does = (what: OnlineDeed): { readonly kind: 'online'; readonly what: OnlineDeed } => ({ kind: 'online', what });
const seatOf = ({ genome, mutations }: Champion) => homeland(born(genome, 0, [...mutations]));

// Rows of three, and arrows if there are more.
type Row = { readonly of: 'mine' | 'rivals'; readonly y: number; readonly rows: number; readonly page: number };
const rowsOf = <Each>(list: readonly Each[], { of, y, rows, page }: Row, make: (each: Each, box: readonly [number, number, number, number]) => Widget): Widget[] => {
  const [most, high] = [rows * 3, rows * 31 - 3];
  const pages = Math.max(1, Math.ceil(list.length / most));
  const now = page % pages;
  const [from, pitch] = pages > 1 ? [127, 111] : [110, 123];
  const turn = (x: number, title: '<' | '>', by: number): Widget => chip([x, y, 16, high], { title, label: `${by < 0 ? 'previous' : 'next'} ${of === 'mine' ? 'animals' : 'players'}`, press: does({ do: 'leaf', of, page: (now + by + pages) % pages }) });
  return [
    ...(pages > 1 ? [turn(108, '<', -1), turn(462, '>', 1)] : []),
    ...list.slice(now * most, (now + 1) * most).map((each, i) => make(each, [from + (i % 3) * pitch, y + Math.floor(i / 3) * 31, pitch - 4, 28])),
  ];
};
const HERE = { here: 'online', fighting: 'in a fight', away: 'not online' } as const;
const rivalHint = ({ name, here, animal }: Rival): string =>
  `${calledOf(animal)}, level ${animal.level}. ${here === 'here' ? `Ask ${name} to fight` : `The computer plays it for ${name}`}`;

const ANSWERS: Readonly<Record<Said, string>> = { waiting: 'waiting for * to say yes', no: '* does not want to fight now', silent: '* did not answer', gone: '* is not free now' };
const wordsIn = ({ stable, mine, live }: Meeting): string => {
  if (stable === null) return 'one moment';
  if (mine === null) return 'only an animal that has beaten the game can fight here. Beat the game first';
  if (live?.asked) return `${live.asked.from} wants to fight you. Choose your animal and press fight`;
  if (live?.asking) return ANSWERS[live.asking.said].replace('*', live.asking.to);
  return stable.rivals.length === 0 ? 'nobody else has an animal here yet' : 'choose your animal, then choose who to fight';
};
const BACK: CardText = { icon: 'back', title: 'back', press: does({ do: 'shut' }) };
const cardsIn = ({ mine, live }: Meeting): CardText[] => {
  if (mine === null) return [BACK];
  if (live?.asked) return [
    { icon: 'bite', cover: 'begin', title: 'fight', press: does({ do: 'accept' }), hint: `${calledOf(mine)} fights` },
    { icon: 'bin', cover: 'delete', title: 'say no', press: does({ do: 'refuse' }) }, BACK,
  ];
  if (live?.asking) return [
    { icon: 'play', cover: 'play', title: 'computer', press: does({ do: 'computer' }), hint: `do not wait: the computer plays for ${live.asking.to}` },
    { icon: 'back', title: 'back', press: does({ do: 'drop' }), hint: 'stop asking' },
  ];
  return [BACK, { icon: 'pencil', cover: 'rename', title: 'rename', press: does({ do: 'call' }), hint: `a name for ${calledOf(mine)}` }];
};
// Who is asking or being asked at the moment.
const busyWith = ({ live }: Meeting): string | null => live?.asked?.from ?? live?.asking?.to ?? null;
export const battlePage = (meeting: Meeting, { caption }: Showing): Page => {
  const { stable, mine, leaf } = meeting;
  const [words, busy, rivals] = [wordsIn(meeting), busyWith(meeting), meeting.stable?.rivals ?? []];
  return {
    place: 'battle', step: 0, alt: words, scene: 'den', zoom: 1, beasts: [],
    widgets: [
      ...cards(cardsIn(meeting)),
      { kind: 'words', x: 292, y: 22, words },
      ...rowsOf(stable?.mine ?? [], { of: 'mine', y: 44, rows: 1, page: leaf.mine }, (each, box) =>
        chip(box, { title: calledOf(each), seat: seatOf(each), on: each.key === mine?.key, press: does({ do: 'mine', key: each.key }), hint: `level ${each.level}` })),
      ...(mine === null || rivals.length === 0 ? [] : [{ kind: 'words', x: 292, y: 84, words: 'other players' } as const]),
      ...rowsOf(rivals, { of: 'rivals', y: 106, rows: 4, page: leaf.rivals }, (each, box) =>
        chip(box, { title: each.name, note: HERE[each.here], seat: seatOf(each.animal), on: each.name === busy, press: mine !== null && busy === null ? does({ do: 'rival', name: each.name }) : null, hint: rivalHint(each) })),
      { kind: 'words', x: 292, y: 249, words: caption },
    ],
  };
};

// ---------- a name for an animal ----------
export const callingPage = (animal: Champion | null, { tick, caption, typed = '' }: Showing): Page => {
  const words = 'give your animal a name. Other players will see it';
  return {
    place: 'name your animal', step: 0, alt: words, scene: 'farm', zoom: 1, beasts: [],
    widgets: [
      ...cards([
        { icon: 'pencil', cover: 'rename', title: 'done', press: typed === '' ? null : does({ do: 'submit' }), hint: typed === '' ? 'type a name first' : '' },
        { icon: 'back', title: 'back', press: does({ do: 'cancel' }), hint: 'you can also name it later, under battle' },
      ]),
      { kind: 'field', box: FIELD_BOX, words: typed, blink: tick % 12 < 7 },
      { kind: 'words', x: 292, y: 93, words },
      ...(animal === null ? [] : [chip([232, 120, 119, 28], { title: typed === '' ? '...' : typed, seat: homeland(creatureOf(animal)), press: null })]),
      { kind: 'words', x: 292, y: 230, words: caption },
    ],
  };
};
// Somebody wants to fight: this hangs from the top of every page, where it covers nothing but the name of the place.
export const challenge = (from: string): Widget => chip([212, 0, 160, 20], { title: `${from} wants to fight`, on: true, press: does({ do: 'battle' }), hint: 'your game waits for you' });
