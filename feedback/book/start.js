// The first page lists what still waits for an answer, and nothing else. The last page lists every answer given.
// Both are made from the one list in things.js, so a thing is never in two places.
import { ask, onNotes } from './notes.js';
import { answers, earlier, GROUPS, isJudged, pastNote, THINGS, waits } from './things.js';
const PICTURES = import.meta.glob('./start/*.png', { eager: true, query: '?url', import: 'default' });
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat()); return e; };
const said = ({ pick, note }) => [pick && `${pick}.`, note.trim()].filter(Boolean).join(' ');

let listening = false, now = null;
const live = fill => { fill(); now = fill; if (!listening) { listening = true; onNotes(() => now?.()); } };

const card = thing => {
  const done = thing.ids.filter(isJudged).length, last = thing.ids.map(earlier).map(id => id && pastNote(id)).find(note => note && (note.pick || note.note.trim()));
  return el('a', { href: thing.href, className: 'todo' },
    thing.picture ? el('img', { src: PICTURES[`./start/${thing.picture}.png`], alt: '' }) : [],
    el('div', {}, el('h4', { textContent: thing.name }), el('p', { textContent: thing.text }),
      last ? el('p', { className: 'last', textContent: `Your note on the drawing before: ${said(last)}` }) : [],
      thing.ids.length > 1 ? el('p', { className: 'mark', textContent: `${done} of ${thing.ids.length} answered` }) : []));
};

// A question is answered where it stands. Built once for a visit, so a box is never rebuilt while you type in it.
const question = thing => el('section', { className: 'question' },
  thing.picture ? el('img', { src: PICTURES[`./start/${thing.picture}.png`], alt: '' }) : [],
  el('div', {}, el('h4', { textContent: thing.name }), el('p', { textContent: thing.text }), ask(thing.ids[0], 'questions', thing.name, thing.answers)));
export const start = main => {
  main.className = 'start';
  // Every question is built once. One that was answered before this visit is hidden as soon as the answers have loaded;
  // one you answer now stays until you leave the page, so you can still add a note. It is marked on the way down, before the answer itself is heard.
  const touched = new Set(), asked = THINGS.filter(thing => thing.answers).map(thing => { const box = question(thing); for (const kind of ['pointerdown', 'click', 'input', 'focusin']) box.addEventListener(kind, () => touched.add(thing), true); return [thing, box]; });
  const count = el('p', { className: 'count' }), head = el('h3'), questions = el('section', { className: 'todos' }, head, el('div', { className: 'questions' }, asked.map(([, box]) => box))), list = el('div', {});
  main.replaceChildren(
    el('section', { className: 'intro' }, el('h2', { textContent: 'To judge' }), count,
      el('p', { textContent: 'Questions are answered right here. For a drawing, open it and answer under it; “Next” at the top takes you to the following one.' })),
    questions, list, el('p', { className: 'done' }, el('a', { href: '#judged', textContent: 'Your answers so far' })));
  live(() => {
    for (const [thing, box] of asked) box.hidden = !waits(thing) && !touched.has(thing);
    const shown = asked.filter(([, box]) => !box.hidden).length, open = asked.filter(([thing]) => waits(thing)).length;
    questions.hidden = !shown; head.textContent = `Questions (${open})`;
    const things = THINGS.filter(thing => !thing.answers && waits(thing)), parts = [open && `${open} ${open === 1 ? 'question' : 'questions'}`, things.length && `${things.length} ${things.length === 1 ? 'thing' : 'things'} to look at`].filter(Boolean);
    count.textContent = parts.length ? `${parts.join(' and ')} wait for your answer. Each one leaves this list once you have answered.` : 'Nothing waits for your answer.';
    list.replaceChildren(...GROUPS.map(group => [group, things.filter(thing => thing.group === group)]).filter(([, each]) => each.length).map(([group, each]) =>
      el('section', { className: 'todos' }, el('h3', { textContent: `${group} (${each.length})` }), el('div', { className: each.some(thing => thing.picture) ? 'grid' : 'grid plain' }, each.map(card)))));
  });
};

const when = at => { const day = new Date(at); return Number.isNaN(day.getTime()) ? '' : day.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
const nameOf = ({ id, about }) => about || THINGS.find(thing => thing.ids.includes(id))?.name || id;
export const judged = main => {
  main.className = 'start';
  live(() => {
    const all = answers(), spoken = THINGS.filter(thing => thing.said);
    main.replaceChildren(
      el('section', { className: 'intro' }, el('h2', { textContent: 'Judged' }), el('p', { textContent: `${all.length} answers, newest first in each group. Press a name to see the drawing.` })),
      ...(spoken.length ? [el('section', { className: 'answers' }, el('h3', { textContent: 'Said in words' }), el('ul', {}, spoken.map(thing => el('li', {}, el('a', { href: thing.href, textContent: thing.name }), ` ${thing.said}`))))] : []),
      ...GROUPS.map(group => [group, all.filter(each => each.group === group)]).filter(([, each]) => each.length).map(([group, each]) => {
        const box = el('details', { className: 'answers' }, el('summary', { textContent: `${group} (${each.length})` }), el('ul', {}, each.map(answer => {
          const row = el('li', {}, el('a', { href: answer.href, textContent: nameOf(answer) }), el('span', { className: 'mark', textContent: ` ${answer.pick || 'Note'}` }), answer.note.trim() ? ` ${answer.note.trim()}` : '', el('small', { textContent: ` ${when(answer.at)}${answer.old ? ', on an earlier drawing' : ''}` }));
          row.querySelector('.mark').dataset.state = answer.pick === 'Not yet' ? 'bad' : answer.pick ? 'done' : 'open'; return row;
        })));
        return box;
      }));
  });
};
// The pages of "Buttons and areas", as one short row of tabs on each of them.
const AREAS = [['buttons', 'Buttons'], ['awards', 'Achievements'], ['making', 'The lab'], ['arena', 'Boss arenas']];
export const areas = here => { const row = el('div', { className: 'fixtabs areatabs', role: 'navigation' }, AREAS.map(([id, textContent]) => { const a = el('a', { href: `#${id}`, textContent }); if (id === here) a.setAttribute('aria-current', 'page'); return a; })); row.setAttribute('aria-label', 'Buttons and areas'); return row; };
