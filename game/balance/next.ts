import { SECRET_IDS, secret } from '../src/rules/secrets.ts';
import { counted, named, pill, said, sub, table, text } from './html.ts';
import type { Block, Cell, Row, Tone } from './html.ts';
import { EVERYONE, nameOf } from './measured.ts';
import { judge } from './players.ts';
import type { Results } from './results.ts';
import { capital, dayOf } from './words.ts';
import data from './next.json' with { type: 'json' };

// Rules that are built and measured but not in the game: what was asked for, what it does to the win rates, and what still needs an answer.
// next.json is written from balance's own result files; nothing here is a rule of the game as it is.
type Run = { readonly id: string; readonly percent: number; readonly low: number; readonly high: number; readonly wins: number; readonly lives: number };
const KINDS = [['starters', 'Farm animals'], ['wild', 'Wild animals'], ['extinct', 'Extinct animals'], ['specials', 'Special crosses']] as const;
const lines = (words: readonly string[]): string[] => words.map((each) => `<p>${text(each)}</p>`);
const HOW = '<p class="key">To answer, press a row and write in the comment box. It shows which row you are answering.</p>';

const who = (id: string): Cell => {
  const cross = SECRET_IDS.find((each) => each === id);
  if (cross !== undefined) return named(capital(secret(cross).name));
  return EVERYONE.some((each) => each === id) ? named(nameOf(id)) : said(id);
};
// The same verdict as everywhere on the page: a miss smaller than the runs can tell counts as on target.
const verdictOf = ({ percent, low, high, lives }: Run, kind: string, { targets, limit }: Results): readonly [string, Tone] => judge({ percent, plusMinus: (high - low) / 2, lives }, targets[kind]?.each, limit);
const each = (results: Results): Row[] => KINDS.flatMap(([kind, title]) => data.each[kind].map((run): Row => {
  const [words, tone] = verdictOf(run, kind, results);
  return { id: `next-${run.id}`, group: title, cells: [who(run.id), counted(run.percent, '%'), said(`${run.low} to ${run.high}%`), { html: text(`${run.wins} of ${run.lives}`), by: run.lives }, { html: pill(words, tone), by: words }] };
}));
const off = (results: Results): string => {
  const count = (kind: (typeof KINDS)[number][0], start: string): number => data.each[kind].filter((run) => verdictOf(run, kind, results)[0].startsWith(start)).length;
  return `wild: ${count('wild', 'Over')} too strong, ${count('wild', 'Under') + count('wild', 'Never')} too weak`;
};

export const next = (results: Results): Block[] => [
  {
    id: 'next', title: 'New rules, not in the game yet', gist: `${data.questions.filter(({ advice }) => advice !== '').length} questions for you`, open: true,
    parts: [
      ...lines(data.intro),
      sub('Questions for you'), HOW,
      table('Questions for you', [{ title: 'Question', words: true }, { title: 'What was measured', words: true }, { title: 'Choices', list: true }, { title: 'My advice', list: true }],
        data.questions.map(({ id, question, facts, choices, advice }) => ({ id: `next-q-${id}`, cells: [said(question), said(facts), said(choices), said(advice)] }))),
      sub('By kind, against your targets'),
      table('By kind, against your targets', [{ title: 'Kind' }, { title: 'Target' }, { title: 'Today', about: 'same dice' }, { title: 'New rules', about: 'same dice' }, { title: 'New rules', about: 'largest run' }, { title: 'Verdict', about: 'new rules' }, { title: 'Note', words: true }],
        data.kinds.map(({ name, kind, target, today, next: after, runs, large, judged, note }) => {
          const [words, tone] = judge(judged, results.targets[kind]?.all, results.limit);
          return { id: `next-kind-${name.toLowerCase().replaceAll(' ', '-')}`, cells: [said(name), said(target), said(today), said(after), said(large === '' ? `${runs.toLocaleString('en-US')} runs each` : large), { html: pill(words, tone) }, said(note)] };
        })),
      `<p class="stamp">Measured ${text(dayOf(data.date))} with the strong player. The two “same dice” columns were played with the same dice, 216 to 400 runs each, so their difference is the rules. The verdict is on the largest run.</p>`,
      sub('What you decided, measured'), HOW,
      table('What you decided, measured', [{ title: 'What' }, { title: 'As you asked', words: true }, { title: 'Today', about: 'runs won' }, { title: 'New', about: 'runs won' }, { title: 'Runs' }, { title: 'State', words: true }],
        data.decisions.map(({ id, name, built, today, next: after, runs, note }) => ({ id: `next-did-${id}`, cells: [said(name), said(built), said(today), said(after), said(runs), said(note)] }))),
    ],
  },
  {
    id: 'next-each', title: 'Every animal on the new rules', gist: off(results),
    parts: [
      '<p>One by one, with the strong player. The range is where the true number lies with 95% certainty: with 50 runs it is wide, so a special cross here can still move by 14 points either way.</p>',
      '<p>Where a special cross is also in “What you decided, measured” above, the number there counts: it has more runs. Unbreakable is 63% there on 420 runs and 50% here on 50; Big ego 62% and 78%; Phantom stripes 68% and 56%; Nine tails 70% and 58%. The runs of 200 each that are going now will settle these.</p>',
      table('Every animal on the new rules', [{ title: 'Name' }, { title: 'Runs won', number: true }, { title: 'Range' }, { title: 'Wins', about: 'of runs' }, { title: 'Verdict' }], each(results), true),
      `<p class="stamp">Measured ${text(dayOf(data.date))}. Farm animals 200 runs each, wild and extinct animals 100, special crosses 50.</p>`,
    ],
  },
];
