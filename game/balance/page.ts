import { readFileSync } from 'node:fs';
import { choosing, folding, following, sorting, unfolding } from './buttons.ts';
import type { History } from './history.ts';
import { enemies } from './enemies.ts';
import { hitRules } from './hits.ts';
import { block, said, table, text } from './html.ts';
import type { Block } from './html.ts';
import { lab } from './lab.ts';
import { wrongs } from './look.ts';
import { farmRates, glance, statsTable, winRates } from './measured.ts';
import type { Results } from './results.ts';
import { animals, crosses, mutations, roundTwo, statuses } from './rules.ts';
import { next } from './next.ts';
import * as notes from './notes.ts';
import { dayOf } from './words.ts';

// The whole page as one file, for claude.ai or any browser: nothing is loaded from anywhere.
const about = 'The balance of a pixel-art animal fighting game: win rates against their targets, every animal, mutation, status and special cross with its numbers, the lab that is planned, and what has changed. A reference page of sortable tables, made from the game’s own rules, with a box for comments beside them. Also a stat sheet, a tier list or patch notes.';

const list = (name: string, title: string, rows: readonly (readonly [string, string])[]): string[] =>
  (rows.length === 0 ? ['<p>Nothing right now.</p>'] : [table(name, [{ title, words: true }, { title: 'Since' }], rows.map(([words, since]) => ({ cells: [said(words), said(dayOf(since))] })))]);
const news = ({ waiting, testing }: Results, { changes }: History): Block[] => {
  const [latest] = changes;
  return [
    { id: 'waiting', title: 'Waiting for your answer', gist: waiting.length === 0 ? 'nothing' : String(waiting.length), open: waiting.length > 0, parts: list('Waiting for your answer', 'Question', waiting.map(({ question, since }) => [question, since])) },
    { id: 'testing', title: 'Being tested', gist: testing.length === 0 ? 'nothing' : `${testing.length} ${testing.length === 1 ? 'thing' : 'things'}`, parts: list('Being tested', 'Change', testing.map(({ what, since }) => [what, since])) },
    { id: 'changes', title: 'Changes in the game', gist: latest === undefined ? 'none known' : `${changes.length} · last ${dayOf(latest.when)}`, parts: [table('Changes in the game', [{ title: 'Change', words: true }, { title: 'When' }, { title: 'Commit' }], changes.map(({ title, when, commit }) => ({ cells: [said(title), said(dayOf(when)), said(commit)] })))] },
  ];
};

const top = (results: Results, blocks: readonly Block[], history: History): string => {
  const [latest] = history.changes;
  const wrong = wrongs(results, blocks, history);
  return `<header><h1>Game balance</h1>
<p class="key">${latest === undefined ? '' : `Rules of ${text(dayOf(latest.when))} (${text(latest.commit)}). `}Measurements of ${text(dayOf(results.updated))}.</p>
${glance(results, history)}<section class="look" aria-label="Needs a look"><h2>Needs a look</h2>${wrong.length === 0 ? '<p>Nothing.</p>' : `<ul>${wrong.map((each) => `<li>${each}</li>`).join('')}</ul>`}</section></header>`;
};

// Beside the page, or under it where there is no room. It works once the page can reach its database, and says so if it can't.
const panel = (rules: string): string => `<aside id="notes" aria-label="Your comments">
<form id="note-form" data-rules="${text(rules)}">
<label for="note-text">Comment</label><p id="note-about" class="key"></p>
<textarea id="note-text" rows="3" maxlength="4000" disabled></textarea>
<div class="send"><button type="submit" disabled>Save</button><p id="note-status" class="key" role="status">Connecting…</p></div>
</form>
<details id="note-past" open><summary id="note-count">Comments</summary><p id="note-news" class="key"></p><ul id="note-list"></ul></details>
</aside>`;

const NAV = [['next', 'New rules'], ['wins', 'Win rates'], ['animals', 'Animals'], ['crosses', 'Special crosses'], ['lab', 'The lab'], ['mutations', 'Mutations'], ['stats', 'Stats'], ['hits', 'Chance to hit'], ['statuses', 'Statuses'], ['enemies', 'Enemies'], ['round-two', 'Round two'], ['changes', 'Changes']] as const;
const STYLE = readFileSync(new URL('page.css', import.meta.url), 'utf8');
const HOT = readFileSync(new URL('hot.html', import.meta.url), 'utf8'); // claude.ai's own, as it is: a new version of the page keeps what you were writing
export const pageOf = (results: Results, history: History): string => {
  const blocks = [...next(results), winRates(results, history), animals(results, history), crosses(results, history), lab(results), farmRates(results, history), mutations(results, history), statsTable(results, history), hitRules(), statuses(), enemies(), roundTwo(), ...news(results, history)];
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Game balance</title><meta name="claude:search" content="${text(about)}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
${STYLE}</style></head><body>
${top(results, blocks, history)}
<nav aria-label="Sections">${NAV.map(([id, title]) => `<a href="#${id}">${text(title)}</a>`).join('')}</nav>
<main>
<p class="chips"><button type="button" data-fold="open">Open all</button><button type="button" data-fold="close">Close all</button></p>
${blocks.map(block).join('\n')}
</main>
${panel(history.changes[0]?.commit ?? '')}
<script>
${[sorting, choosing, unfolding, folding].map((each) => `(${each.toString()})();`).join('\n')}
const follow = ${following.toString()};
addEventListener('hashchange', follow);
document.addEventListener('click', ({ target }) => { if (target.closest('a[href^="#"]')) setTimeout(follow); }); // the same link twice changes no hash
follow();
{
${Object.entries(notes).map(([name, each]) => `const ${name} = ${each.toString()};`).join('\n')}
if (innerWidth < 900) document.getElementById('note-past').open = false;
noting();
}
</script>
${HOT}</body></html>
`;
};
