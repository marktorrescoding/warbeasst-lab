// The three stars an animal can win: three drawings of each to choose from, beside names, and the moment one is won. Pictures from the game's own code; the moving ones play by themselves.
import { ask } from './notes.js';
const PICTURES = import.meta.glob('./stars/*.png', { eager: true, query: '?url', import: 'default' });
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat()); return e; };
const picture = (file, caption, about) => el('figure', {}, el('img', { src: PICTURES[`./stars/${file}.png`], alt: `${about}, ${caption}` }), el('figcaption', { textContent: caption }));
const KINDS = [
  ['gold', 'Gold star', 'For winning with a pure animal.', ['A: cut like a gem', 'B: plump', 'C: plain, with a shine']],
  ['mutated', 'Mutated star', 'For winning with an ordinary cross.', ['A: it grew an eye, and blinks', 'B: one arm grew on', 'C: it grew a mouth']],
  ['rainbow', 'Rainbow star', 'For winning with a special cross.', ['A: stripes', 'B: a color for each arm', 'C: the colors move']],
];
const section = (name, text, look, pictures, box) => el('section', { className: `button over ${look}` }, el('h2', { textContent: name }), el('p', { textContent: text }), el('div', { className: 'starry' }, pictures), box);
export const stars = () => [
  ...KINDS.map(([id, name, text, looks]) => section(name, text, 'three', looks.map((caption, i) => picture(`${id}-${'ABC'[i]}`, caption, name)), ask(`star-${id}`, 'stars', name, ['A', 'B', 'C', 'None']))),
  section('Stars beside names', 'An animal can hold all three. A player shows every kind they have won.', '', [picture('picker', 'Choosing an animal', 'Stars'), picture('names', 'Choosing a player', 'Stars')], ask('star-names', 'stars', 'Stars beside names')),
  section('Winning a star', 'It falls beside the big word when the light comes back.', 'three', [picture('given-rainbow', 'Special cross', 'Winning'), picture('given-gold', 'Pure animal', 'Winning'), picture('given-mutated', 'Ordinary cross', 'Winning')], ask('star-given', 'stars', 'Winning a star')),
];
