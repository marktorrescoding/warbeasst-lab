// The buttons that are settled. The achievement cards have a page of their own, awards.js. Pictures from the game's own pages at four pixels a step: see prototype5/look/r6.
import { ask } from './notes.js';
import { hexes } from './hexes.js';
import { online } from './online.js';
import { howto } from './howto.js';
import { stars } from './stars.js';
const PICTURES = import.meta.glob('./buttons/*.png', { eager: true, query: '?url', import: 'default' });
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat()); return e; };
// id, name, what changed, [caption, picture], answers, wide: one above the other
// Judged, with the answer still showing. The lab’s buttons are on the lab page now.
const JUDGED = [
  ['aim-3', 'Aim buttons', 'B, and the tail has the olive of A. The gold one is the one picked, the grey one is broken off.', [['Today', 'again-aim-today'], ['New', 'again-aim']], undefined, 'sets'],
  ['names-3', 'Player names', 'Junior is new and has no animal yet, so there was nothing to show. Now a paw print until the first run.', [['Last version', 'again-names-last'], ['New', 'again-names']], undefined, 'over'],
  ['award-2', 'Achievement', 'Only the name and one funny line. The elephant has its broken jaw.', [['Last version', 'again-award-last'], ['New', 'again-award']], undefined, 'over'],
  ['toast', 'When you earn an achievement', 'It plays at the bottom of the screen.', [['Dogwolf', 'again-toast-dogwolf'], ['Poacher', 'again-toast-poacher']], undefined, 'over'],
  ['crack-2', 'Broken part', 'You can still press it, but it hits at half strength. The halved power is in red, and the cracks reach the left side.', [['Basic attack today', 'now-crack-bite'], ['Head broken', 'new-crack-thin-bite'], ['Special attack today', 'now-crack-special'], ['Head broken', 'new-crack-thin-special']], undefined, ''],
  ['skip-2', 'Skip', 'You chose the rabbit from before.', [['Before: the one you chose', 'old-skip'], ['In the game today', 'now-skip']], undefined, ''],
  ['inherit-2', 'A mutation from your old body', 'The normal mutation buttons, showing it on your animal, along the bottom like at home.', [['Today', 'now-inherit'], ['Approved', 'new-inherit']], undefined, 'over narrow'],
  ['close-2', 'Close', 'Cleaner bones.', [['Before', 'old-close'], ['Approved', 'new-close']], undefined, ''],
];
const SETTLED = [['settings', 'Settings'], ['sure', 'Rename, restart, delete and again'], ['off', 'Sound and music off'], ['row', 'Focus and the fight log', 1], ['scales', 'Compare stats'], ['arrows', 'Arrows beside the animals', 1], ['pages', 'Arrows and Done in How to play', 1], ['older', 'Older, in the fight log'], ['senses', 'Senses'], ['more', 'More achievements'], ['shut', 'A button you cannot press now'], ['labels', 'Labels', 1], ['brags', 'Achievements', 1]];
const picture = (file, name, caption) => el('figure', {}, el('img', { className: file, src: PICTURES[`./buttons/${file}.png`], alt: `${name}, ${caption.toLowerCase()}` }), el('figcaption', { textContent: caption }));
export const buttons = main => {
  main.className = 'wide';
  const card = ([id, name, text, pictures, answers, look]) => el('section', { className: `button ${look}` }, el('h2', { textContent: name }), el('p', { textContent: text }), el('div', { className: 'both' }, pictures.map(([caption, file]) => picture(file, name, caption))), ask(`btn-${id}`, 'buttons', name, answers));
  main.append(...online(), ...hexes(), ...stars(), ...howto());
  main.append(el('details', { className: 'button over settled' }, el('summary', { textContent: 'Judged, going into the game' }), ...JUDGED.map(card)));
  main.append(el('details', { className: 'button over settled' }, el('summary', { textContent: 'Approved buttons, already in the game' }), ...SETTLED.map(([id, name, wide]) => el('section', { className: `button${wide ? ' over' : ''}` }, el('h3', { textContent: name }), el('div', { className: 'both one' }, picture(`new-${id}`, name, 'Approved')))),));
};
