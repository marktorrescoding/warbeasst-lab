// How to play as it was and as it is now in the game on this computer, page by page, each with its own answer. Pictures taken from the game itself.
import { ask } from './notes.js';
const PICTURES = import.meta.glob('./howto/*.png', { eager: true, query: '?url', import: 'default' });
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat()); return e; };
const picture = (file, caption, about) => el('figure', {}, el('img', { src: PICTURES[`./howto/${file}.png`], alt: `${about}, ${caption}` }), el('figcaption', { textContent: caption }));
const PAGES = [
  ['1', 'Page 1: a fight', 'The same page with its pictures. New in the text: 20% more hit chance at full charge.', ['before-1'], 'after-1'],
  ['2', 'Page 2: where to hit, guard and focus', 'New: the whole focus bonus, and that focus does not work on your guard. Gone: “a hurt part weakens its stats”, which was wrong. Only a broken part does.', ['before-2'], 'after-2'],
  ['3', 'Page 3: more about a fight', 'A new page: hit chances, what a broken part does, every status with its numbers, the last stand.', [], 'after-3'],
  ['4', 'Page 4: the stats', 'It was page 3. Each stat now says what one point does.', ['before-3'], 'after-4'],
  ['5', 'Page 5: between fights', 'The old pages 4 and 5 are one page now, so that everything fits in five. It lost its pictures: the buttons after a win, the three heads and the strips of areas. You did not ask for that, so say here if you want them back. New: numbers for lick wounds, feast and stalk, what dying costs, fleeing from a boss.', ['before-4', 'before-5'], 'after-5'],
  ['lab', 'The lab’s own page', 'Shown in the lab, apart from the five. It describes the lab as it is in the game today, not the new lab rules.', ['before-6'], 'after-6'],
];
export const howto = () => PAGES.map(([id, name, text, before, after]) => el('section', { className: 'button over howto' }, el('h2', { textContent: `How to play. ${name}` }), el('p', { textContent: text }),
  el('div', { className: 'starry' }, before.map((file, i) => picture(file, before.length > 1 ? `Before, page ${i + 4}` : 'Before', name)), picture(after, 'Now', name)),
  ask(`howto-${id}`, 'howto', `How to play, ${name}`, before.length === 0 ? ['Good', 'Not good'] : ['The new one', 'The old one'])));
