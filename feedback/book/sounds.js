// Every sound in the game, as it is recorded, each with an answer of its own. The files are the game's own, from game/public/sounds.
import { answer, ask, noteOf, onNotes } from './notes.js';
import { SOUND_LIST, SOUNDS } from './soundlist.js';
const FILES = import.meta.glob('./sounds/*.mp3', { eager: true, query: '?url', import: 'default' });
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat()); return e; };
const ALL = SOUND_LIST, keyOf = file => `sound-${file}`, open = file => { const note = noteOf(keyOf(file)); return !note || !(note.pick || note.note.trim()); };
export const sounds = main => {
  main.className = 'wide';
  const left = el('p', { className: 'count' }), rest = el('button', { className: 'rest', textContent: 'The rest are good', onclick: () => { for (const [file, name] of ALL) if (open(file)) answer(keyOf(file), 'sounds', name, 'Good'); } });
  const tell = () => { const n = ALL.filter(([file]) => open(file)).length; left.textContent = n ? `${n} of ${ALL.length} still wait for an answer.` : `All ${ALL.length} are answered.`; rest.hidden = !n; };
  main.append(el('section', { className: 'button over' }, el('h2', { textContent: 'Sounds' }),
    el('p', { textContent: 'Every sound in the game today, as it is recorded. In the game a big animal sounds deeper and a small one higher. Say Not yet with a note where one is wrong; when only good ones are left, one button answers them all. The music is not here yet.' }), left, rest),
  ...SOUNDS.map(([group, list]) => el('section', { className: 'button over' }, el('h2', { textContent: group }), el('div', { className: 'sounds' }, list.map(([file, name, about]) => {
    const audio = el('audio', { controls: true, preload: 'none', src: FILES[`./sounds/${file}.mp3`] });
    return el('div', { className: 'sound' }, el('h3', { textContent: name }), about ? el('p', { textContent: about }) : [], audio, ask(keyOf(file), 'sounds', name));
  })))));
  tell(); onNotes(() => { if (left.isConnected) tell(); });
};
