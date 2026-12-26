// The pages for playing online: password, battle, naming an animal, the list of players, a challenge, the fight. Stills from the game's own code.
import { ask } from './notes.js';
const PICTURES = import.meta.glob('./online/*.png', { eager: true, query: '?url', import: 'default' });
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat()); return e; };
const section = (id, name, text, pictures, answers) => el('section', { className: 'button over online' }, el('h2', { textContent: name }), el('p', { textContent: text }), el('div', { className: 'starry' }, pictures.map(([file, caption]) => el('figure', {}, el('img', { src: PICTURES[`./online/${file}.png`], alt: `${name}, ${caption}` }), el('figcaption', { textContent: caption })))), ask(`net-${id}`, 'online', name, answers));
export const online = () => [
  section('password', 'Password', 'It comes after you pick or type your name. Each letter is a paw.', [['password', 'You played before'], ['newone', 'A new player']]),
  section('start', 'Battle button', 'A new button on the start page.', [['start', 'Start page']]),
  section('naming', 'Naming your winner', 'After you beat the game. Other players see this name.', [['won', 'One more button'], ['naming', 'Typing the name']]),
  section('list', 'Who to fight', 'Your winners on top, other players below. Only animals that beat the game are here.', [['lobby', 'Choosing'], ['waiting', 'You asked Will']]),
  section('asked', 'Somebody wants to fight you', 'The red button hangs over any page. Press it to answer.', [['hanging', 'The button'], ['asked', 'Your answer']]),
  section('fight', 'The fight', 'It opens with both names for a moment. Then it is a normal fight, but you cannot see where the other player aims.', [['begins', 'The opening'], ['fight', 'Your turn']]),
  section('end', 'The end', 'Nobody loses their animal.', [['end-won', 'You win'], ['end-lost', 'You lose']], ['Good', 'Plain words: You win, You lose', 'Not yet']),
];
