import { draw, geneOf, SHEET } from '../t2/game/src/art/animal.ts';
import { born, canUse, moveOf, nameOf, purebred, ripeOf, statOf, ways } from '../t2/game/src/rules/creature.ts';
import { mutation, MUTATION_IDS, SLOTS } from '../t2/game/src/rules/moves.ts';
import { secret, SECRET_IDS } from '../t2/game/src/rules/secrets.ts';
import { area, AREA_IDS, species, STARTERS, STATS } from '../t2/game/src/rules/species.ts';
import { UNIQUE, unique } from '../t2/prototype5/unique.js';
import { UNIQUE_B } from '../t2/prototype5/unique-b.js';
import { LOOK_TEXT, MODELS } from './content.js';
import { keep, kept } from './kept.js';
import { ask, noteOf, onNotes, verdictOf } from './notes.js';
import { again, demo, how, play, show } from './stage.ts';
import { areas, judged, start } from './start.js';
import { crossKey, earlier, nextAfter } from './things.js';

const main = document.querySelector('main'), theater = document.getElementById('theater'), SINCE = '26 Dec, three pages', SPRITES = 'newest sprites', CROSSES = 'newest crosses';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.flat()); return e; };
// The answer belongs to the newest drawing. What was said about an earlier one stays readable under it.
const newest = id => (id.startsWith('special-') ? crossKey(id.slice(8)) : id === 'animal-megatherium' ? 'newest2-megatherium--megatherium' : id.replace(/^animal-/, 'newest-'));
const judge = (id, round, about, fresh = newest(id)) => { told = null; document.getElementById('verdict').replaceChildren(ask(fresh, round, about)); }; // an empty box for each animal; older notes are not shown here
let told = null;
// A blank page says nothing: whatever goes wrong is written where the animals should be.
const trouble = error => { console.error(error); main.prepend(Object.assign(document.createElement('p'), { className: 'trouble', textContent: `Something on this page did not load or draw: ${error?.message ?? error}. Reloading may help. If it does not, please pass this line on.` })); };
addEventListener('error', e => trouble(e.error ?? e.message)); addEventListener('unhandledrejection', e => trouble(e.reason));
const title = text => text.charAt(0).toUpperCase() + text.slice(1);
const SPECIAL = SECRET_IDS.filter(id => LOOK_TEXT[id]);
const HOMES = [{ place: 'farm', name: 'Farm', ids: STARTERS }, ...AREA_IDS.map(id => ({ place: `wild ${id}`, name: title(area(id).name), later: area(id).mutated.replace(/\b\w/g, c => c.toUpperCase()), ids: [...area(id).prey, area(id).boss], boss: area(id).boss }))];
const EVERYONE = HOMES.flatMap(({ ids }) => ids), homeOf = id => HOMES.find(({ ids }) => ids.includes(id)), nice = id => title(species(id).name);
const EVERYONE_SHOWN = [...EVERYONE.map(each => `animal-${each}`), ...SPECIAL.map(each => `special-${each}`)]; // the arrows walk through all of them
const ownName = (creature, id) => unique(geneOf({ ...creature, mutations: [] }), id)?.name ?? (id === 'spines' && creature.genome.body === 'porcupine' ? 'Acupuncture' : undefined);

const NS = 'http://www.w3.org/2000/svg', svg = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text !== undefined) e.textContent = text; return e; };
const hexagon = creature => {
  const R = 84, at = (i, v) => { const a = -Math.PI / 2 + i * Math.PI / 3; return [150 + Math.cos(a) * R * v / 5, 126 + Math.sin(a) * R * v / 5]; }, ring = f => STATS.map((_, i) => at(i, f(i)).map(n => n.toFixed(1)).join(',')).join(' ');
  const values = STATS.map(stat => statOf(creature, stat)), pic = svg('svg', { class: 'hex', viewBox: '0 0 300 252', role: 'img', 'aria-label': STATS.map((s, i) => `${s} ${+values[i].toFixed(1)}`).join(', ') });
  pic.append(svg('polygon', { class: 'full', points: ring(() => 5) }), ...[1, 2, 3, 4].map(v => svg('polygon', { class: 'web', points: ring(() => v) })), svg('polygon', { class: 'mine', points: ring(i => Math.min(6.2, values[i])) }));
  STATS.forEach((stat, i) => { const [x, y] = at(i, Math.max(5, Math.min(6.2, values[i]))), side = [0, 1, 1, 0, -1, -1][i], t = svg('text', { x: x + side * 8, y: y + [-10, -2, 8, 20, 8, -2][i], 'text-anchor': ['middle', 'start', 'end'][side < 0 ? 2 : side] }, `${title(stat)} `); t.append(svg('tspan', { class: 'n' }, String(+values[i].toFixed(1)))); pic.append(t); });
  return pic;
};
const fact = (name, text) => el('p', { className: 'fact' }, el('b', { textContent: name }), text);
const DOES = { stun: 'stun', blind: 'blind', fear: 'scare', bleed: 'make it bleed', poison: 'poison' };
const later = (id, { move, text }) => { const does = DOES[move.inflict], from = does && !text.includes('full charge') ? ripeOf(born(purebred(id)), 'special', move.inflict) : 0; return from > 3 ? `, and ${from} to ${does}` : ''; };
const abilityOf = id => { const { special } = species(id); return fact(title(special.kind === 'move' ? special.move.name : special.name), `${title(special.text)}.${special.kind === 'move' ? ` Needs 3 charge${later(id, special)}.` : ' Always on.'}`); };
const ownAbility = id => fact(title(secret(id).ability), `${title(secret(id).text)}. In place of its parents’ abilities.`);

// A picture shows the whole animal. Big ones fill it and small ones do not, so sizes can be compared, but nothing gets too tiny to see.
const picture = (canvas, { px, W, H, GX, GY }, tight = 118) => {
  let left = W, right = 0, top = H;
  for (let i = 3; i < px.length; i += 4) if (px[i]) { const at = i >> 2, x = at % W; left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, Math.floor(at / W)); }
  const high = Math.max(tight, GY - top + 16, Math.ceil((right - left + 16) / 1.5)), wide = Math.round(high * 1.5);
  canvas.width = wide; canvas.height = high; canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px), W, H), Math.round((wide - left - right) / 2), high - 8 - GY);
};
const drawn = creature => ({ px: draw(geneOf(creature), { tick: 20 }), W: SHEET.w, H: SHEET.h, GX: SHEET.x, GY: SHEET.y });
// Drawn when it comes into view, a few at a time, so the page never stalls.
const waiting = new Map(), queue = []; let pumping = false;
const pump = () => { const job = queue.shift(); if (!job) { pumping = false; return; } job(); setTimeout(pump, 0); };
const near = new IntersectionObserver(all => { for (const { target, isIntersecting } of all) if (isIntersecting && waiting.has(target)) { const creature = waiting.get(target); waiting.delete(target); near.unobserve(target); queue.push(() => { if (target.isConnected) picture(target, drawn(creature)); }); if (!pumping) { pumping = true; setTimeout(pump, 0); } } }, { rootMargin: '300px' });
const soon = (canvas, creature) => { canvas.width = 180; canvas.height = 120; waiting.set(canvas, creature); near.observe(canvas); return canvas; };
const tile = (href, name, creature, place, current, press = () => { location.hash = href; theater.scrollIntoView({ block: 'start' }); }, id = href) => {
  const a = el('button', { className: 'pick', onclick: press }, soon(el('canvas'), creature), el('b', { textContent: name })); a.dataset.place = place.replace(/^\w+ /, ''); if (id) { a.dataset.verdict = newest(id); a.dataset.pick = verdictOf(newest(id)); } if (current) a.setAttribute('aria-current', 'true'); return a;
};
const beside = creature => { // the new picture, and today's as soon as it is there
  const now = el('canvas'), old = el('canvas'); picture(now, drawn(creature)); old.width = now.width; old.height = now.height;
  import('./today.js').then(m => picture(old, m.drawn(creature), now.height)).catch(trouble);
  return el('div', { className: 'beside' }, el('figure', {}, now, el('figcaption', { textContent: 'New' })), el('figure', {}, old, el('figcaption', { textContent: 'In the game today' })));
};
const sheet = (name, where, facts, creature, more = []) => el('section', { className: 'sheet' }, el('div', {}, el('h2', { textContent: name }), el('p', { className: 'where', textContent: where }), ...facts), hexagon(creature), el('div', {}, beside(creature), ...more));

const press = (label, onclick, pressed) => { const b = el('button', { textContent: label, onclick: () => onclick(b) }); if (pressed !== undefined) b.setAttribute('aria-pressed', pressed); return b; };
const toggle = (label, get, set) => press(label, b => { set(!get()); b.setAttribute('aria-pressed', get()); }, get());
const FOES = ['wolf', 'hare', 'pig', 'giraffe', 'mammoth'];
let current = null;
const perform = (creature, place) => {
  const { secret: hidden, genome } = creature, able = id => moveOf(creature, id), leg = able('leg').name, first = able('special') ? 'special' : 'bite', moves = [...(able('special') ? [['special', able('special').name]] : []), ['bite', 'bite'], ['leg', { scratch: 'claw', stomp: 'kick', jab: 'punch' }[leg] ?? leg], ['body', 'body slam'], ['call', able('call').name], ['guard', 'guard'], ...(hidden === null && genome.special === 'moose' ? [['shed', 'shed']] : []), ['hurt', 'get hurt'], ['fall', 'fall']];
  current = creature; document.getElementById('moves').replaceChildren(...moves.map(([id, label]) => { const b = press(title(label), () => play(id)); if (id === 'special') b.className = 'star'; return b; }));
  show(creature, place, first);
};
how.full = kept.full ?? how.full; how.slow = kept.slow ?? how.slow; if (EVERYONE.includes(kept.foe)) how.foe = kept.foe; for (const part of ['head', 'legs', 'tail']) if (kept.wounds?.includes(part)) how.wounds.add(part);
const settings = () => keep({ full: how.full, slow: how.slow, foe: how.foe, wounds: [...how.wounds] });
const wound = part => toggle(`Broken ${part}`, () => how.wounds.has(part), on => { if (on) how.wounds.add(part); else how.wounds.delete(part); settings(); again(); });
const foe = el('select', { onchange: () => { how.foe = foe.value; settings(); again(); } }, FOES.map(id => el('option', { value: id, selected: id === how.foe, textContent: nice(id) }))); foe.id = 'foe';
document.getElementById('extras').replaceChildren(toggle('Full charge', () => how.full, on => { how.full = on; settings(); }), toggle('Slow', () => how.slow, on => { how.slow = on; settings(); }), wound('head'), wound('legs'), wound('tail'), el('label', {}, 'Against ', foe));

onNotes(() => { told?.(); for (const a of document.querySelectorAll('[data-verdict]')) a.dataset.pick = verdictOf(a.dataset.verdict); });

let around = [];
const step = by => { if (around.length) { const i = around.indexOf(location.hash.slice(1)); location.hash = around[(Math.max(0, i) + by + around.length) % around.length]; } };
document.getElementById('prev').onclick = () => step(-1); document.getElementById('next').onclick = () => step(1);
addEventListener('keydown', e => { if (e.target.matches('select, textarea')) return; if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });

// Under every sheet: three ways on, then every animal by its home, then every special cross. One page for all of them.
const more = (href, textContent) => el('a', { href, className: 'more', textContent });
const shelves = here => [
  el('section', { className: 'ways' }, more('#splicer', 'Cross any two'), more('#mutations', 'Mutations'), more('#moves', 'Moves and animations')),
  ...HOMES.map(home => el('section', { className: 'group' }, el('h3', { textContent: home.later ? `${home.name}, then ${home.later}` : home.name }), el('div', { className: 'picks' }, home.ids.map(each => tile(`animal-${each}`, nice(each), born(purebred(each)), home.place, here === `animal-${each}`))))),
  el('section', { className: 'group' }, el('h3', { textContent: `Special crosses, all ${SPECIAL.length}` }), el('div', { className: 'picks' }, SPECIAL.map(each => tile(`special-${each}`, title(secret(each).name), born(crossOf(each)), 'laboratory', here === `special-${each}`)))),
];
const animals = id => {
  const { place, name, boss } = homeOf(id), creature = born(purebred(id)), pair = SPECIAL.find(s => secret(s).pair.includes(id)), partner = pair && secret(pair).pair.find(p => p !== id);
  around = EVERYONE_SHOWN;
  main.replaceChildren(sheet(nice(id), `${name}${id === boss ? ', extinct' : ''}`, [abilityOf(id), ...(pair ? [fact('Special partner', `${nice(partner)}, for ${secret(pair).name}.`)] : [])], creature), ...shelves(`animal-${id}`));
  judge(`animal-${id}`, SPRITES, nice(id)); perform(creature, place);
};

const BEST = { dogwolf: 2, stink: 4, blur: 4, undying: 4, phantom: 6, zen: 4, fortress: 4, ghost: 8, bone: 6, minotaur: 4, reaper: 4, ego: 4, highhorse: 4, loudmouth: 4, hogzilla: 5, awakening: 4 }, chosen = { ...kept.chosen }; // which of the twelve builds to show first
const crossOf = id => ways(...secret(id).pair)[chosen[id] ?? BEST[id] ?? 0];
const specials = id => {
  const { name, pair } = secret(id), all = ways(...pair), pick = chosen[id] ?? BEST[id] ?? 0, creature = born(all[pick]), focused = document.activeElement?.id === 'build';
  around = EVERYONE_SHOWN;
  const choose = el('select', { id: 'build', onchange: () => { chosen[id] = Number(choose.value); keep({ chosen }); specials(id); } }, all.flatMap((g, i) => (i % 2 !== pick % 2 ? [] : [el('option', { value: i, selected: i === pick, textContent: `${species(g.head).name} head, ${species(g.body).name} body, ${species(g.legs).name} legs, ${species(g.tail).name} tail` })])));
  main.replaceChildren(sheet(title(name), `${nice(pair[0])} + ${species(pair[1]).name}`, [ownAbility(id), el('p', {}, el('a', { href: `#patterns-crosses-${id}`, textContent: 'Old and new, moving in step' })), fact('Look', LOOK_TEXT[id].replace(/: press “Face left”|: press any attack and its eyes snap open/, '')), el('label', { className: 'pickone' }, 'Which parts', choose)], creature),
    ...shelves(`special-${id}`));
  judge(`special-${id}`, CROSSES, `${title(name)}: ${['head', 'body', 'legs', 'tail'].map(p => `${all[pick][p]} ${p}`).join(', ')}`); perform(creature, 'laboratory'); if (focused) document.getElementById('build').focus();
};

const PARTS = ['head', 'body', 'legs', 'tail'], SPLITS = PARTS.flatMap((a, i) => PARTS.slice(i + 1).map(b => [a, b]));
const lab = { a: 'moose', b: 'zebra', split: 0, senses: 0, grown: {} }, was = kept.lab; if (was && was.a !== was.b && [was.a, was.b].every(id => EVERYONE.includes(id)) && SPLITS[was.split] && [0, 1].includes(was.senses)) Object.assign(lab, was);
const any = list => list[Math.floor(Math.random() * list.length)];
const splicer = () => {
  // A move needs the body part it is done with. A special cross has an ability of its own.
  const { a, b, grown } = lab, all = ways(a, b), free = born(all[0]).secret !== null, may = i => free || canUse(all[i], all[i].special);
  if (![0, 1].some(i => may(lab.split * 2 + i))) lab.split = SPLITS.findIndex((_, i) => may(i * 2) || may(i * 2 + 1));
  if (!may(lab.split * 2 + lab.senses)) lab.senses = 1 - lab.senses;
  keep({ lab }); const { split, senses } = lab, genome = all[split * 2 + senses], mutations = Object.values(grown).filter(id => MUTATION_IDS.includes(id)), creature = born(genome, 0, mutations), hidden = creature.secret, focus = document.activeElement?.id;
  around = []; theater.className = 'fixed';
  const parent = (key, label) => { const s = el('select', { id: `parent-${key}`, onchange: () => { const other = key === 'a' ? 'b' : 'a'; if (lab[other] === s.value) lab[other] = lab[key]; lab[key] = s.value; splicer(); } }, HOMES.map(home => el('optgroup', { label: home.name }, home.ids.map(id => el('option', { value: id, selected: lab[key] === id, textContent: nice(id) }))))); return el('label', { className: 'pickone' }, label, s); };
  const chips = (key, labels, can) => el('div', { className: 'chips' }, labels.map((text, i) => { const c = el('button', { id: `${key}-${i}`, textContent: text, disabled: !can(i), onclick: () => { lab[key] = i; splicer(); } }); c.setAttribute('aria-pressed', lab[key] === i); return c; }));
  const grows = SLOTS.flatMap(slot => MUTATION_IDS.filter(id => mutation(id).part === slot).map(id => { const on = grown[slot] === id, t = tile('', title(ownName(creature, id) ?? mutation(id).name), born(genome, 0, [id]), 'laboratory', false, () => { lab.grown[slot] = on ? '' : id; splicer(); }); t.id = `grow-${id}`; t.title = mutation(id).text; t.setAttribute('aria-pressed', on); return t; }));
  const shuffle = el('button', { id: 'shuffle', className: 'lab', textContent: 'Shuffle', onclick: () => { lab.a = any(EVERYONE); lab.b = any(EVERYONE.filter(id => id !== lab.a)); lab.split = Math.floor(Math.random() * 6); lab.senses = Math.floor(Math.random() * 2); lab.grown = {}; splicer(); } });
  const mutant = el('button', { id: 'mutate', className: 'lab', textContent: 'Random mutations', onclick: () => { lab.grown = Object.fromEntries(SLOTS.filter(() => Math.random() < .5).map(slot => [slot, any(MUTATION_IDS.filter(id => mutation(id).part === slot))])); splicer(); } });
  main.replaceChildren(sheet(hidden ? title(secret(hidden).name) : title(nameOf(genome)), hidden ? `${nice(a)} + ${species(b).name}. You found a special cross!` : `${nice(a)} + ${species(b).name}`, [hidden ? ownAbility(hidden) : abilityOf(genome.special), ...mutations.map(id => { const own = ownName(creature, id); return fact(own ? `${own} (${mutation(id).name})` : title(mutation(id).name), `${title(mutation(id).text)}.`); })], creature,
    [el('div', { className: 'two' }, parent('a', 'First parent'), parent('b', 'Second parent'))]),
  el('section', { className: 'group' }, el('fieldset', {}, el('legend', { textContent: `Two parts from the ${species(a).name}` }), chips('split', SPLITS.map(pair => pair.join(' + ')), i => may(i * 2) || may(i * 2 + 1))),
    el('fieldset', {}, el('legend', { textContent: 'Senses and ability' }), chips('senses', [0, 1].map(i => { const way = all[split * 2 + i], { special } = species(way.special); return `${species(way.senses).name} senses, ${species(way.special).name} ability${may(split * 2 + i) ? '' : ` (needs its ${special.move.part})`}`; }), i => may(split * 2 + i))),
    el('fieldset', {}, el('legend', { textContent: 'Mutations' }), el('div', { className: 'picks six' }, grows))));
  const parts4 = ['head', 'body', 'legs', 'tail'].map(p => genome[p]); judge(`cross-${[...parts4, ...mutations].join('-')}`, CROSSES, `${PARTS.map((p, i) => `${species(parts4[i]).name} ${p}`).join(', ')}${mutations.length ? `, with ${mutations.map(m => mutation(m).name).join(', ')}` : ''}`);
  perform(creature, 'laboratory'); document.getElementById('moves').append(shuffle, mutant); if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
};

const TWISTS = [...UNIQUE, ...UNIQUE_B, { mutation: 'spines', animals: ['porcupine'], name: 'Acupuncture' }], WEARS = { housecat: 'cat', bear: 'grizzly' }; // two heads go by another name in the drawings
const mutations = (animal = 'wolf', id = 'venom') => {
  keep({ mutant: [animal, id] });
  const creature = born(purebred(animal), 0, [id]), own = ownName(creature, id); around = []; theater.className = 'fixed';
  const try_ = (who, what, name) => tile('', name, born(purebred(who), 0, [what]), homeOf(who).place, who === animal && what === id, () => { mutations(who, what); theater.scrollIntoView({ block: 'start' }); });
  main.replaceChildren(sheet(own ?? title(mutation(id).name), nice(animal), [fact(title(mutation(id).name), `${title(mutation(id).text)}.`)], creature), ...SLOTS.map(slot => el('section', { className: 'group' }, el('h3', { textContent: title(slot) }), el('div', { className: 'list' }, MUTATION_IDS.filter(each => mutation(each).part === slot).map(each => { const twist = TWISTS.find(u => u.mutation === each), star = WEARS[twist.animals[0]] ?? twist.animals[0]; return el('div', {}, fact(title(mutation(each).name), `${title(mutation(each).text)}.`), el('div', { className: 'two' }, try_(MODELS[each], each, nice(MODELS[each])), try_(star, each, twist.name))); })))));
  judge(`mutation-${id}-${animal}`, SPRITES, `${nice(animal)} with ${mutation(id).name}`); perform(creature, homeOf(animal).place); const uses = { head: 'bite', legs: 'leg', tail: 'body' }[mutation(id).part]; if (id === 'dread' || id === 'glow') play('call'); else if (uses) play(uses);
};

// Loaded only when its tab is opened.
const lazy = async (load, name) => { theater.hidden = true; around = []; main.replaceChildren(el('p', { textContent: 'Loading…' })); const made = await load(); if (location.hash.slice(1) !== name) return; main.replaceChildren(); made[name](main); };
const fixing = async key => { theater.hidden = true; around = []; main.replaceChildren(el('p', { textContent: 'Loading…' })); main.className = 'wide'; const here = location.hash, { fixes, PAGE_IDS } = await import('./fixes.js'); if (location.hash !== here) return; main.replaceChildren(); fixes(main, PAGE_IDS.includes(key) ? key : PAGE_IDS.includes(kept.fix) ? kept.fix : PAGE_IDS[0], EVERYONE); if (PAGE_IDS.includes(key)) keep({ fix: key }); };
const judging = async key => { theater.hidden = true; around = []; main.replaceChildren(el('p', { textContent: 'Loading…' })); const here = location.hash, { moves } = await import('./moves.js'); if (location.hash !== here) return; main.replaceChildren(); moves(main, key); };
const patternsPage = async key => { theater.hidden = true; around = []; main.replaceChildren(el('p', { textContent: 'Loading…' })); const here = location.hash, { patterns } = await import('./patterns.js'); if (location.hash !== here) return; main.replaceChildren(); patterns(main, key); };
const route = () => { try { go(); } catch (error) { main.replaceChildren(); trouble(error); } document.body.dataset.ready = 1; };
const go = () => {
  queue.length = 0; waiting.clear(); near.disconnect(); theater.className = ''; theater.hidden = false; main.className = '';
  const open = location.hash.slice(1), hash = open || (kept.since === SINCE && typeof kept.open === 'string' && kept.open) || 'start', [view, ...rest] = hash.split('-'), id = rest.join('-'), tab = { start: 'start', judged: 'judged', fix: 'fixes', fixes: 'fixes', moves: 'moves', patterns: 'patterns', pattern: 'patterns', faces: 'patterns', face: 'patterns', buttons: 'buttons', awards: 'awards', sounds: 'sounds', lab: 'lab', making: 'making', arena: 'arena', animal: 'animals', special: 'special', secret: 'special', secrets: 'special', splicer: 'splicer', mutations: 'mutations', finer: 'finer', engine: 'engine' }[view] ?? 'animals';
  const group = { start: 'judge', judged: 'judge', buttons: 'things', awards: 'things', sounds: 'sounds', making: 'things', arena: 'things', lab: 'things' }[tab] ?? 'book';
  for (const a of document.querySelectorAll('#groups a')) if (a.dataset.group === group) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  if (!open) { try { history.replaceState(null, '', `#${hash}`); } catch { location.hash = hash; return; } }
  keep({ open: hash, since: SINCE });
  if (tab === 'start') { theater.hidden = true; around = []; main.replaceChildren(); start(main); } else if (tab === 'judged') { theater.hidden = true; around = []; main.replaceChildren(); judged(main); } else if (tab === 'fixes') fixing(id).catch(trouble); else if (tab === 'patterns') patternsPage(view === 'patterns' ? id : 'faces').catch(trouble); else if (tab === 'special') specials(SPECIAL.includes(id) ? id : SPECIAL[0]); else if (tab === 'splicer') splicer(); else if (tab === 'mutations') mutations(...(EVERYONE.includes(kept.mutant?.[0]) && MUTATION_IDS.includes(kept.mutant[1]) ? kept.mutant : [])); else if (tab === 'finer') lazy(() => import('./finer.js'), 'finer').catch(trouble); else if (tab === 'moves') judging(id).catch(trouble); else if (['buttons', 'awards', 'arena', 'making'].includes(tab)) lazy(() => ({ buttons: () => import('./buttons.js'), awards: () => import('./awards.js'), arena: () => import('./bossarena.js'), making: () => import('./making.js') })[tab](), tab).then(() => { if (location.hash === `#${tab}`) main.prepend(areas(tab)); }).catch(trouble); else if (tab === 'sounds') lazy(() => import('./sounds.js'), 'sounds').catch(trouble); else if (tab === 'lab') lazy(() => import('./lab.js'), 'lab').catch(trouble); else if (tab === 'engine') lazy(() => import('./engine.js'), 'engine').catch(trouble); else animals(EVERYONE.includes(id) ? id : 'megatherium');
};
// One press from any page to the next thing that waits.
const nextUp = () => { const link = document.getElementById('nextup'), here = location.hash, thing = here === '#start' || here === '#judged' ? null : nextAfter(here); link.hidden = !thing; if (thing) { link.href = thing.href; link.textContent = `Next: ${thing.name}`; } };
onNotes(nextUp); addEventListener('hashchange', () => { route(); nextUp(); }); route(); nextUp();
Object.assign(window, { book: { demo, play, EVERYONE, SPECIAL, drawn, born, purebred, crossOf, now: () => current, left: () => waiting.size + queue.length } });
