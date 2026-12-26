// The hexagon of the game, drawn like the one in the lab: what a mutation added at home, and what was lowered in a fight. Old beside new, from the game's own code.
import { ask } from './notes.js';
const PICTURES = import.meta.glob('./hexes/*.png', { eager: true, query: '?url', import: 'default' });
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat()); return e; };
const picture = (file, caption, about) => el('figure', {}, el('img', { src: PICTURES[`./hexes/${file}.png`], alt: `${about}, ${caption}` }), el('figcaption', { textContent: caption }));
const section = (id, name, text) => el('section', { className: 'button over hexes' }, el('h2', { textContent: name }), el('p', { textContent: text }), el('div', { className: 'starry' }, picture(`${id}-new-close`, 'New', name), picture(`${id}-old-close`, 'Today', name), picture(`${id}-new`, 'New, whole screen', name), picture(`${id}-old`, 'Today, whole screen', name)), ask(`hex-${id}`, 'hexagon', name));
export const hexes = () => [
  section('home', 'Hexagon between areas', 'A line for each number, 6 at the edge. Green is what it was born with, purple is what mutations changed.'),
  section('fight', 'Hexagon in a fight', 'Mutations count as green here. Blue is what a stat is now; the green number and line stay.'),
];
