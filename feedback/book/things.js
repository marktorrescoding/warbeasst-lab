// Every thing that is asked about, once: its name, where it is shown, and the answers that belong to it.
// "To judge" lists the ones still waiting, "Judged" the answers given. A new card goes into THINGS and nowhere else.
import { everyNote, noteOf, onNotes } from './notes.js';
import AWARDS from './awards.json';
import { SOUND_IDS } from './soundlist.js';
import BEFORE_26 from './before.json'; // his answers on the animal and cross sheets up to 26 December, cleared from the boxes at his wish

// Crosses drawn again after the answer to their first redraw: the new drawing gets a new answer, the old one stays readable.
export const SECOND = ['ego', 'minotaur', 'zen', 'fortress', 'blur', 'awakening', 'juggernaut', 'ninetails', 'dogwolf'];
export const THIRD = ['fortress', 'zen', 'ninetails', 'awakening', 'blur']; // and once more after that
export const crossKey = id => (THIRD.includes(id) ? `redrawn3-${id}` : SECOND.includes(id) ? `redrawn2-${id}` : `redrawn-${id}`);
// The answer given to the drawing before this one, if this one has a key of its own.
const BEFORE = { 'making-choice-3': 'making-choice-2', 'making-left-2': 'making-left', 'pattern-saw-2': 'pattern-saw', 'move-hyena-2': 'animal-hyena', 'newest2-megatherium': 'newest-megatherium', 'arena-delta-2': 'arena-delta', 'move-signature': 'newest-megatherium' };
export const earlier = key => (key.startsWith('redrawn3-') ? key.replace('redrawn3-', 'redrawn2-') : key.startsWith('redrawn2-') ? key.replace('redrawn2-', 'redrawn-') : BEFORE[key] ?? null);

// What changed in each of the nine, in a line.
const AGAIN = { ego: 'The first drawing again.', zen: 'The short neck of today’s drawing, with the camel’s tail and capybara feet. The head is further right, clear of the humps.', minotaur: 'The bull’s own face again, on the new body and horns.', fortress: 'Two tusks: the front one before the trunk, the back one behind it.', blur: 'The back legs flow into the feet, and the spots go down to the toes.', awakening: 'Today’s horns are back. The rest is as it was.', juggernaut: 'Rear tusk lower.', ninetails: 'A neck halfway between the short one and the long one.', dogwolf: 'A soft edge round the ear.' };
const CROSSES = { ego: 'Big ego', minotaur: 'Minotaur', zen: 'Zen', fortress: 'Fortress', blur: 'Blur', awakening: 'Rude awakening', juggernaut: 'Juggernaut', ninetails: 'Nine tails', dogwolf: 'Dogwolf', loudmouth: 'Loudmouth', stampede: 'Stampede', highhorse: 'High horse', unbreakable: 'Unbreakable', undying: 'Undying', reaper: 'Reaper', stink: 'Stink bomb', eyes: 'Dead eye', devil: 'Devil horns', headbanger: 'Headbanger', hogzilla: 'Hogzilla', evergreen: 'Evergreen', bone: 'Bone eater', phantom: 'Phantom stripes', ghost: 'Ghost saber' };
const many = (before, ids) => ids.split(' ').map(id => before + id);

export const GROUPS = ['Questions', 'Special crosses', 'Animals', 'Buttons and screens', 'Moves', 'Arenas', 'Sounds'];
// Newest first within each group. `said`: answered in words outside the book, so it does not wait.
// Questions: answered on the first page, with their own choices. `answers` marks one.
const q = (id, name, text, answers, picture) => ({ group: 'Questions', name, href: '#start', ids: [`q-${id}`], text, answers, picture });
const QUESTIONS = [
  q('public-buttons', 'Put the four approved buttons on the public game?', 'Skip, Close, a mutation from your old body and the low lab buttons. They are in the game on this computer and all 760 tests pass. No rule and no save changes, so no run ends for anyone.', ['Yes', 'Not yet']),
  q('lab-head-tail', 'The lab: are head and tail luck?', 'In the new lab you pick the body and the legs, as you said. Head and tail are left to luck. Your older rule said “who gives which part”, which could mean all four.', ['Luck is right', 'I pick all four']),
  q('lab-begin-light', 'The lab: does Begin use up a light?', 'Today a light goes out only when you press Discard. Begin keeps all the lights that are left.', ['Only Discard', 'Begin too']),
  q('oldbody-row', 'Mutations from your old body: a second row?', 'With five or six of them the buttons need a second row. On a very big animal it covers the hind legs. You have only seen a row of up to three.', ['Fine', 'Change it'], 'q-oldbody'),
  q('oldbody-line', 'The line “One from your last body”', 'This line above those buttons is new. Nobody asked for it.', ['Keep it', 'Take it out']),
  q('same-start', 'Should every special move start the same at any charge?', 'The six signature moves now start the same, charged or not. The ordinary special moves and Peekaboo still start differently at full charge.', ['All moves', 'Only signature moves']),
  q('minotaur-dogwolf', 'Put the approved Minotaur and Dogwolf into the game?', 'You approved both drawings on 26 December. They are not in the game yet.', ['Yes', 'Wait']),
  q('toast-covers', 'The pop-up for an achievement covers buttons', 'For about five seconds it lies over the mutation buttons at home, and over Focus, Flee, Head and Body in a fight. The first press puts it away, the next one reaches the button under it.', ['Fine', 'Move it'], 'q-toast'),
  q('toast-sound', 'The pop-up has no sound yet', 'Should earning an achievement make a sound?', ['Add a sound', 'Leave it silent']),
  q('names-15', 'The name page shows 15 players, not 32', 'The name buttons are larger now, so fewer fit. Everyone else can still type their name.', ['Fine', 'Change it'], 'q-names'),
  q('best-animal', 'A player with no last body shows their best animal ever', 'The paw print is only for a player who has neither a last body nor a best animal.', ['Fine', 'Change it']),
  q('lab-phone-names', 'On a phone the names on the three lowest lab buttons are small', 'Back, Brags and Record. They can be read but are smaller than the others.', ['Fine', 'Make them bigger']),
  q('bigego-dots', 'Big ego changed by a few hundred dots', 'It keeps today’s design, but the shared redrawing moved 122 dots in one head order and 264 in the other. It is in the public game like that.', ['Fine', 'Exactly as before']),
  q('earlier-note', 'Your earlier note under a thing drawn again', 'Under the answer box of a thing drawn again, the book shows what you said about the drawing before. Everything else from before is cleared.', ['Keep it', 'Take it out']),
  q('star-special', 'Where does a special cross show its rainbow star?', 'A special cross is not in the list of animals you pick from. The pictures of the stars show it on single animals for now.', ['On both its parents', 'Beside its achievement', 'Both']),
  q('old-status', 'Asked on 22 December, not in the game: point at a status to see what it does', 'Bleed, rage, fear and the others show beside the health bar, but nothing explains them when you point at them or press them.', ['Add it', 'Later', 'Drop it']),
  q('old-boss-tune', 'Asked on 23 December: boss music starts too early', 'It should start when the boss comes on screen, not during the feast before. I could not confirm in the code that this was fixed.', ['Fix it', 'It is fine now']),
  q('old-hints', 'Asked on 23 December, not in the game: hints for some special crosses', 'Your idea was that three quarters of the special crosses show up as hints and a quarter must be discovered. Today every one stays hidden until you make it.', ['Add hints', 'Keep all hidden']),
  q('lab-promise', 'A special cross: the lab’s promise or its own stats?', 'Every special cross has fixed stats of its own. The lab promises health and speed before you make the cross. When the two differ, which wins? The lab card keeps the promise.', ['The promise', 'Its own stats']),
  q('lab-name', 'Should a cross’s name show that it is a cross?', 'A cross with the head and body of one animal is called just that animal: a lion with boar legs and tail is “Lion”. It works like this in the game today.', ['Lion is fine', 'Lion Boar']),
  q('lab-barred', 'After a discard: barred for how long?', 'You said the two animals of a discarded cross are barred. The lab card bars them for good: neither can ever be crossed again, with any animal.', ['For good', 'Until the lab recharges']),
  q('pvp-first-day', 'Player against player on the first day', 'Only an animal that has beaten the game can fight another player, as you said. Everyone starts fresh online, so until someone wins, nobody has an animal to fight with. Letting every animal from an ended run fight is a one-line change.', ['Winners only', 'Every ended run, for now']),
  q('hex-enemy', 'The new hexagon in a fight: the enemy’s numbers too?', 'In a fight the new hexagon shows your numbers, and the enemy only as a red shape.', ['Shape is enough', 'Show them'], 'q-hexenemy'),
  q('pvp-cat', 'Player against player: the cat’s nine lives', 'In a fight against another player the cat gets one last stand, like every animal, and not its nine lives.', ['Good', 'Give it more']),
  q('online-extra', 'The online game: five things built that you did not ask for', '1. A turn against a player lasts 60 seconds, then the computer chooses for you. 2. Renaming and deleting a player go through the server, and deleting removes the animals and the saved run for good. 3. Against misuse: 10 wrong passwords in 10 minutes block a name, and one address can make 30 new names a day. 4. The win screen says who got the star, in the public game too. 5. A win from before the stars gets its star if it is the best run on record. The real screens are in the folder for_nick, “26 playing online and stars”.', ['All fine', 'Change something']),
  q('phone-touch', 'Playing on a phone held sideways: two small changes', '1. How to play’s close and next-page buttons are now big enough for a finger; they look the same. 2. An explanation you tap (a stat, a status, a locked button) now stays until you touch something else. With a mouse nothing changes. Still small for a finger, because more room needs a new layout: the lab’s bottom row and part buttons, the sound, music and gear buttons, and the animals on the start page. All of them worked when tapped. Not tried on a real phone. Pictures are in the folder for_nick, “27 playing on a phone”.', ['Fine', 'Change something']),
  q('designer-choices', 'Six choices the designer made in the new cards', '1. By touch, the first press on Discard says what happens and the second discards. 2. The round lights above the lab’s buttons are gone, since the vials on the wall do that now. 3. In the hexagon a raised stat is blue like a lowered one, and the number says which way it went. 4. The hexagon’s panel no longer covers the health bars. 5. A fight between players opens with both names and “vs” for about two seconds. 6. Its end says “Top dog” or “Underdog”, and “beat”, not “killed”, since a lost fight removes no animal.', ['All fine', 'Change something']),
  q('deploy-push', 'Deploying to Render: push the code to your GitHub first?', 'Render builds from the branch “redesign” on your GitHub, so everything made since 23 December has to be pushed there before you can deploy. Nothing has been pushed and nothing has been deployed or signed up for. The steps are in DEPLOY.md.', ['Yes, push redesign', 'Not yet']),
  q('deploy-database', 'Render’s free database is deleted after 30 days', 'With it go all players and their animals. Either you pay for the database, or you put a date in your calendar to move it before then. DEPLOY.md says how. Their pages do not say whether signing up asks for a card.', ['Free for now, with a date', 'Pay for it']),
];
export const THINGS = [
  ...QUESTIONS,
  { group: 'Sounds', name: 'Every sound in the game', href: '#sounds', ids: SOUND_IDS, text: 'All 74, as recorded, with an answer for each. One button says the rest are good.' },
  ...Object.entries(CROSSES).map(([id, name]) => ({ group: 'Special crosses', name, href: AGAIN[id] ? `#patterns-crosses-${id}` : `#special-${id}`, ids: [crossKey(id)], picture: AGAIN[id] ? `cross-${id}` : undefined, text: AGAIN[id] ?? 'Today beside new, every move.' })),
  { group: 'Animals', name: 'Elephant', href: '#animal-elephant', picture: 'elephant', ids: ['newest-elephant'], text: 'Tusks curved like the mammoth’s, smaller.' },
  { group: 'Animals', name: 'Giant sloth', href: '#patterns-feet', picture: 'sloth', ids: ['newest2-megatherium'], text: 'The fur runs on down over the feet. Last beside new.' },
  { group: 'Animals', name: 'Elephant and mammoth ears', href: '#patterns-ears', picture: 'ears', ids: ['pattern-ears'], text: 'Folds, a rolled edge and a shadow. They spread in a call and fold back in pain.' },
  { group: 'Animals', name: 'Standing still', href: '#patterns-idle', picture: 'idle', ids: ['pattern-idle'], text: 'The mammoth’s head stays above its shoulders.' },
  { group: 'Animals', name: 'Saw teeth, bigger', href: '#patterns-saw', picture: 'saw2', ids: ['pattern-saw-2'], text: 'The points are about a third longer and a little wider. Last beside new, on every animal and special cross.' },
  { group: 'Animals', name: 'Redrawn animals, seven pages', href: '#patterns-markings', picture: 'patterns', ids: many('pattern-', 'markings hooves necks guard hurt legs stuck'), text: 'Markings, hooves, necks, guard, getting hurt, a broken leg, teeth and ears.', said: 'You said on 26 December that all the redraws look good.' },
  { group: 'Animals', name: 'Faces', href: '#patterns-faces', ids: ['pattern-faces'], text: 'The redrawn faces, in a call.' },
  { group: 'Buttons and screens', name: 'Playing online', href: '#buttons', picture: 'online', ids: many('net-', 'password start naming list asked fight end'), text: 'Password, the battle button, naming your winner, the list of players, a challenge, and how a fight opens and ends.' },
  { group: 'Buttons and screens', name: 'The hexagon', href: '#buttons', picture: 'hexagon', ids: ['hex-home', 'hex-fight'], text: 'The lab’s hexagon in the whole game. Purple is what mutations changed, blue is what a fight changed.' },
  { group: 'Buttons and screens', name: 'How to play, rewritten', href: '#buttons', picture: 'howto', ids: many('howto-', '1 2 3 4 5 lab'), text: 'Five pages with every rule and its numbers, before and now, and the lab’s own page. Page 5 lost its pictures to make room.' },
  { group: 'Buttons and screens', name: 'The stars', href: '#buttons', picture: 'stars', ids: many('star-', 'gold mutated rainbow names given'), text: 'Gold, mutated and rainbow, three drawings of each. Beside names, and the moment you win one.' },
  { group: 'Buttons and screens', name: 'The lab', href: '#making', picture: 'lab', ids: ['making-choice-3', 'making-names', 'making-left-2', 'making-luck', 'making-grade', 'making'], text: 'Drawn again to your rules: two parts from each parent, you pick the ability, and a light on the wall runs empty while each cross is made. Point at Discard to read what it does. Five pairs of names for Safe and Risky to choose from.' },
  { group: 'Buttons and screens', name: 'Every achievement card', href: '#awards', picture: 'awards', ids: AWARDS.map(([id]) => `btn-award-all--${id}`), text: 'All 45, each with its animal and one funny line, and an answer for each. One button says the rest are good.' },
  { group: 'Buttons and screens', name: 'Aim buttons, player names, achievements', href: '#buttons', picture: 'buttons', ids: many('btn-', 'aim-3 names-3 award-2 toast'), text: 'Aim in B with the olive tail, a paw print for a new player, the achievement card with one funny line, and what plays when you earn one.' },
  { group: 'Buttons and screens', name: 'Buttons you have judged', href: '#buttons', ids: many('btn-', 'crack-2 skip-2 inherit-2 close-2 lab-low lab-wood'), text: 'Broken part, Skip, a mutation from your old body, Close, the lab’s buttons.' },
  { group: 'Moves', name: 'Signature moves start the same', href: '#moves-signature', picture: 'signature', ids: ['move-signature'], text: 'Each extinct animal’s own move has one start and one tell, charged or not.' },
  { group: 'Moves', name: 'The hyena’s neck bite', href: '#moves-hyena', picture: 'hyena', ids: ['move-hyena-2'], text: 'A neck grab, a hold, one bite down. No shaking. Last beside new.' },
  { group: 'Moves', name: 'Great antlers', href: '#moves-antlers', picture: 'antlers', ids: ['move-antlers-2'], text: 'Without full charge the enemy now falls too: once over, onto its back.' },
  { group: 'Moves', name: 'The burp after a feast', href: '#moves-burp', ids: ['move-burp'], text: 'The sound and the little cloud.' },
  { group: 'Arenas', name: 'Giant sloth’s arena, delta', href: '#arena', picture: 'arena-delta', ids: ['arena-delta-2'], text: 'The claw marks stay on the cliff. No eyes in the cave in round two. If this is the right direction, the other bosses follow, each in its own area.' },
  { group: 'Arenas', name: 'Boss arena, tundra', href: '#arena', picture: 'arena', ids: ['arena-tundra'], text: 'The mammoth’s arena.' },
];

// What was said about the drawing before this one, under its answer box. It fills itself when the notes arrive.
const lines = new Set();
onNotes(() => { for (const fill of [...lines]) fill(); });
export const beforeLine = key => {
  const old = earlier(key), line = Object.assign(document.createElement('p'), { className: 'before' });
  const fill = () => { const note = old && pastNote(old); line.hidden = !note || !(note.pick || note.note.trim()); if (!line.hidden) line.textContent = `Your note on the drawing before this one: ${[note.pick && `${note.pick}.`, note.note].filter(Boolean).join(' ')}`; if (!old) lines.delete(fill); };
  lines.add(fill); fill(); return line;
};
const said = note => Boolean(note && (note.pick || note.note.trim()));
// The answer to an earlier drawing: from the book's notes, or from the ones cleared on 26 December.
export const pastNote = id => (said(noteOf(id)) ? noteOf(id) : BEFORE_26[id] ?? null);
// Answered: under its own key, for any one animal on its page (key--animal), or before the boxes were cleared.
export const isJudged = id => said(noteOf(id)) || id in BEFORE_26 || everyNote().some(([key, note]) => key.startsWith(`${id}--`) && said(note));
export const waits = thing => !thing.said && thing.ids.some(id => !isJudged(id));
export const waiting = () => THINGS.filter(waits);
// Things with a drawing to open. Questions are answered on the first page itself.
const shown = () => waiting().filter(thing => !thing.answers);
// The next thing that waits after the page that is open, for the link in the header.
export const nextAfter = hash => { const list = shown(), at = list.findIndex(thing => thing.href === hash); return list[(at + 1) % list.length] ?? null; };

// Where an answer's drawing is shown, and which kind of thing it is, from its key alone.
const KINDS = [
  [/^(redrawn[23]?|special)-(.+)$/, 'Special crosses', m => (SECOND.includes(m[2]) && m[1] !== 'special' ? `#patterns-crosses-${m[2]}` : `#special-${m[2]}`)],
  [/^newest2-/, 'Animals', () => '#patterns-feet'],
  [/^(newest|animal)-(.+)$/, 'Animals', m => `#animal-${m[2]}`],
  [/^pattern-(.+)$/, 'Animals', m => `#patterns-${m[1].replace(/--.*$/, '').replace(/-2$/, '')}`],
  [/^(mutation|cross|again)-/, 'Animals', m => (m[1] === 'mutation' ? '#mutations' : m[1] === 'cross' ? '#splicer' : '#patterns')],
  [/^q-/, 'Questions', () => '#start'],
  [/^sound-/, 'Sounds', () => '#sounds'],
  [/^btn-award-all--/, 'Buttons and screens', () => '#awards'],
  [/^(btn-|net-|hex-|star-|howto-|making)/, 'Buttons and screens', m => (m[1] === 'making' ? '#making' : '#buttons')],
  [/^move-(antlers|burp|hyena|signature)?/, 'Moves', m => `#moves-${m[1] ?? 'starts'}`],
  [/^note-/, 'Moves', () => '#moves-blows'],
  [/^arena-/, 'Arenas', () => '#arena'],
];
const placeOf = id => { for (const [test, group, href] of KINDS) { const m = test.exec(id); if (m) return { group, href: href(m) }; } return { group: 'Animals', href: '#animals' }; };
// An answer is about an earlier drawing when a newer key for the same thing exists.
const NEWER = [[/^special-(.+)$/, m => crossKey(m[1])], [/^redrawn-(.+)$/, m => (SECOND.includes(m[1]) ? `redrawn2-${m[1]}` : null)], [/^redrawn2-(.+)$/, m => (THIRD.includes(m[1]) ? `redrawn3-${m[1]}` : null)], [/^newest-megatherium$/, () => 'newest2-megatherium'], [/^arena-delta$/, () => 'arena-delta-2'], [/^animal-(.+)$/, m => `newest-${m[1]}`], [/^btn-(aim|names)(-2)?$/, m => `btn-${m[1]}-3`], [/^btn-(inherit|close|skip)$/, m => `btn-${m[1]}-2`], [/^btn-(award|brags)$/, () => 'btn-award-2'], [/^btn-crack-thin$/, () => 'btn-crack-2'], [/^move-antlers$/, () => 'move-antlers-2'], [/^making-choice(-2)?$/, () => 'making-choice-3'], [/^making-left$/, () => 'making-left-2'], [/^pattern-saw$/, () => 'pattern-saw-2']];
const isOld = id => NEWER.some(([test, to]) => { const m = test.exec(id); return m && to(m) !== null; });
// Every answer given, newest first, with where it belongs.
export const answers = () => everyNote().filter(([id]) => isJudged(id)).map(([id, note]) => ({ id, ...note, ...placeOf(id), old: isOld(id) })).sort((a, b) => String(b.at).localeCompare(String(a.at)));
