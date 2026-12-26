// Every achievement card, each with an answer of its own. The pictures come from the game's own code, one pixel for each dot.
import { answer, ask, noteOf, onNotes } from './notes.js';
import LIST from './awards.json';
const PICTURES = import.meta.glob('./awards/*.png', { eager: true, query: '?url', import: 'default' });
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat()); return e; };
const keyOf = id => `btn-award-all--${id}`, open = id => { const note = noteOf(keyOf(id)); return !note || !(note.pick || note.note.trim()); };
export const awards = main => {
  main.className = 'wide';
  const left = el('p', { className: 'count' }), rest = el('button', { className: 'rest', textContent: 'The rest are good', onclick: () => { for (const [id, title] of LIST) if (open(id)) answer(keyOf(id), 'achievements', title, 'Good'); tell(); } });
  const tell = () => { const n = LIST.filter(([id]) => open(id)).length; left.textContent = n ? `${n} of ${LIST.length} still wait for an answer.` : `All ${LIST.length} are answered.`; rest.hidden = !n; };
  main.append(el('section', { className: 'button over' }, el('h2', { textContent: 'Every achievement card' }),
    el('p', { textContent: 'All 45, like the three you liked. Say Not yet with a note where a joke or a picture is off. When only good ones are left, one button answers them all.' }), left, rest,
    el('div', { className: 'awards' }, LIST.map(([id, title, line]) => el('div', { className: 'award' }, el('img', { src: PICTURES[`./awards/${id}.png`], alt: `${title}: ${line}`, width: 544, height: 208 }), ask(keyOf(id), 'achievements', title))))));
  tell(); onNotes(() => { if (left.isConnected) tell(); });
};
