import { said, sub, table, text } from './html.ts';
import type { Block } from './html.ts';
import { dayOf } from './words.ts';
import data from './next.json' with { type: 'json' };

// What is about the whole game and waits for an answer: rules, the lab, suggestions. next.json is written from balance's own result files.
// Whatever is about one animal or one special cross is not here: it stands in that one's own row, further down.
const HOW = '<p class="key">To answer, press a row and write in the comment box. It shows which row you are answering.</p>';
const COLUMNS = [{ title: 'What', words: true }, { title: 'What was measured', words: true }, { title: 'Choices', list: true }, { title: 'My advice', list: true }];

export const next = (): Block[] => [{
  id: 'next', title: 'For you to decide', gist: data.sections.map(({ title, rows }) => `${rows.length} ${title.toLowerCase()}`).join(' · '), open: true,
  parts: [
    ...data.intro.map((each) => `<p>${text(each)}</p>`), HOW,
    ...data.sections.flatMap(({ title, rows }) => [sub(title), table(title, COLUMNS, rows.map(({ id, what, facts, choices, advice }) => ({ id: `next-q-${id}`, cells: [said(what), said(facts), said(choices), said(advice)] })))]),
    `<p class="stamp">Measured ${text(dayOf(data.date))} with the strong player.</p>`,
  ],
}];
