import assert from 'node:assert/strict';
import { saveNote } from '../balance/notes.ts';
import next from '../balance/next.json' with { type: 'json' };
import { pageOf } from '../balance/page.ts';
import { inGame } from '../balance/rules.ts';
import { results } from '../balance/results.ts';
import { capital } from '../balance/words.ts';
import { RULES } from '../src/rules/balance.ts';
import { born, builds, purebred, statOf } from '../src/rules/creature.ts';
import { mutation, MUTATION_IDS, STATUSES } from '../src/rules/moves.ts';
import type { Perks, Status } from '../src/rules/moves.ts';
import { bossesOf } from '../src/rules/pack.ts';
import { secret, SECRET_IDS } from '../src/rules/secrets.ts';
import { area, AREA_IDS, species, STATS } from '../src/rules/species.ts';
import type { SpeciesId } from '../src/rules/species.ts';
import { check, ruled } from './arena.ts';
import { EVERYONE, has, LINE, NOW, plain, rowIn, tidy } from './reading.ts';

const page = pageOf(results, NOW);
const nameOfAbility = (id: SpeciesId): string => { const { special } = species(id); return special.kind === 'move' ? special.move.name : special.name; };

check('every animal is on the balance page, with the stats it has in the game', () => {
  assert.equal(EVERYONE.length, 48);
  for (const id of EVERYONE) {
    const { name, special } = species(id);
    const stats = STATS.map((stat) => statOf(born(purebred(id)), stat));
    has(rowIn(page, `animal-${id}`), `|${name}|`, `|${nameOfAbility(id)}|`, `|${[...stats, stats.reduce((a, b) => a + b, 0)].map(tidy).join('|')}|`);
    if (special.kind === 'move' && special.move.power > 0) has(rowIn(page, `animal-${id}`), `power ${tidy(special.move.power * 100)}`);
  }
});
const numbersOf = (perks: Perks): string[] => {
  const known = [[perks.thorns, RULES.thorns, '% health'], [perks.lucky, RULES.insight, ' points'], ...[perks['slip bite'], perks['slip leg'], perks['slip body']].map((slip) => [slip, RULES.slip, '%'] as const)] as const;
  return known.flatMap(([n, each, unit]) => (n === undefined ? [] : [`${tidy(n * each * 100)}${unit}`]));
};
check('every mutation is on it, with its numbers', () => {
  for (const id of MUTATION_IDS) {
    const { name, stats = {}, inflict = {}, ripe, perks = {} } = mutation(id);
    const row = rowIn(page, `mutation-${id}`);
    has(row, `|${name}|`, ...STATS.flatMap((stat) => { const by = stats[stat]; return by === undefined ? [] : [`${by < 0 ? '−' : '+'}${Math.abs(by)} ${stat}`]; }));
    for (const status of Object.values(inflict)) has(row, `from ${ripe ?? RULES.ripe[status]} charge`);
    has(row, ...numbersOf(perks));
  }
});
check('every status is on it, with the charge it needs and how long it lasts', () => {
  for (const status of STATUSES) has(rowIn(page, `status-${status}`), `|${status === 'rage' ? RULES.specialCharge : RULES.ripe[status]}|`, status === 'poison' ? 'whole fight' : `|${RULES.lastsFor[status]} turn`);
  has(rowIn(page, 'status-bleed'), `${tidy(RULES.bleed * 100)}% health`);
  has(rowIn(page, 'status-poison'), `${tidy(RULES.poison * 100)}% health`);
});
const causes = (status: Status): string => rowIn(page, `status-${status}`);
check('a status names everything that causes it: moves with a charge of their own, mutations and special crosses', () => {
  has(causes('rage'), "hook 'em", 'adrenal glands', 'minotaur');
  has(causes('blind'), 'peekaboo (from 4)', 'spray', 'stink bomb');
  has(causes('stun'), 'unsuspecting', 'headbanger');
});
check('every special cross is on it, with its parents and its points', () => {
  for (const id of SECRET_IDS) {
    const { name, ability, pair } = secret(id);
    const beasts = builds(...pair).map((genome) => born(genome));
    const row = rowIn(page, `cross-${id}`);
    has(row, `|${name}|`, ...pair.map((each) => species(each).name), `${capital(ability)}:`);
    for (const stat of STATS) has(row, ...[Math.min, Math.max].map((end) => tidy(end(...beasts.map((beast) => statOf(beast, stat))))));
    const points = beasts.map((beast) => STATS.reduce((sum, stat) => sum + statOf(beast, stat), 0));
    has(row, tidy(Math.min(...points)), tidy(Math.max(...points)));
  }
});
check('round two is on it as the game draws it', () => {
  has(rowIn(page, 'mutants'), `|${[...RULES.mutants, RULES.mutants[5] + 1].join('|')}|`);
  for (const id of AREA_IDS) has(rowIn(page, `boss-${id}`), species(area(id).boss).name, `|${bossesOf(id).flat().length}|`);
});
check('every kind of enemy is on it, with its strength and its level', () => {
  const { skill, fierce, tough } = RULES;
  const wanted = { wild: [fierce.prey, tough.prey], mutated: [fierce.prey, tough.prey], boss: [fierce.boss, tough.boss], mutant: [fierce.mutant, tough.boss], rare: [fierce.prey, tough.prey], last: [fierce.last, tough.boss] };
  assert.deepEqual(Object.keys(wanted).toSorted(), Object.keys(skill).toSorted());
  for (const [kind, level] of Object.entries(skill)) has(rowIn(page, `enemy-${kind}`), `|${level}|`);
  for (const [kind, shares] of Object.entries(wanted)) has(rowIn(page, `enemy-${kind}`), `|${shares.map((value) => `${tidy(value * 100)}%`).join('|')}|`);
  has(rowIn(page, 'enemy-boss'), `false stance ${tidy((RULES.wits[skill.boss]?.feint ?? 0) * 100)}% of the time`);
  has(rowIn(page, 'enemy-last'), `each of its moves ${RULES.wits[skill.last]?.dreams ?? 0} times`);
});
check('two kinds of enemy on one level are said to be the same', () => {
  assert.ok(!rowIn(page, 'enemy-mutated').includes('The same as'));
  ruled({ skill: { ...RULES.skill, mutated: RULES.skill.wild } }, () => { has(rowIn(pageOf(results, NOW), 'enemy-mutated'), 'The same as the row above.'); });
});
check('it says how charge starts and what a last stand costs', () => {
  const { start, apart, rally: { cost } } = RULES;
  has(plain(page), `start with ${start - apart}, ${start} and ${start + apart} charge`, `buy it back for ${cost} DNA`, '2 last stands instead of 1');
});
check('the part to decide holds every row it was given, and an animal or special cross has one row only, in its own table', () => {
  const rows = next.sections.flatMap((section) => section.rows);
  assert.ok(rows.length > 0);
  for (const { id, what, facts } of rows) {
    assert.ok(what !== '' && facts !== '', id);
    has(rowIn(page, `next-q-${id}`), what);
  }
  assert.equal(new Set(rows.map(({ id }) => id)).size, rows.length);
  for (const id of [...EVERYONE.map((each) => `animal-${each}`), ...SECRET_IDS.map((each) => `cross-${each}`)]) assert.equal(page.split(`<tbody id="${id}"`).length, 2, id);
  for (const id of [...EVERYONE, ...SECRET_IDS]) assert.ok(!page.includes(`id="next-${id}"`), id);
});
check('long tables start closed, and what they hold is still in the page', () => {
  const open = [...page.matchAll(/<details class="block" id="([^"]+)" open>/g)].map(([, id]) => id);
  assert.deepEqual(open, results.waiting.length === 0 ? ['next', 'wins'] : ['next', 'wins', 'waiting']); // next: a few short tables
});
check('the page is one safe file that loads nothing', () => {
  assert.match(page, /^<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>Game balance<\/title><meta name="claude:search" content="[^"]+">/);
  assert.doesNotMatch(page, /https?:|<link|@import|url\(| src=(?!"data:image\/png;base64,)/); // pictures are in the page itself
  assert.ok(page.includes('A &lt;b&gt;batch&lt;/b&gt;'));
  for (const [, name] of page.matchAll(/href="#([^"]+)"/g)) assert.ok(page.includes(` id="${name}"`), name);
});

check('a line is proposed until every build in the game has it', () => {
  assert.equal(inGame([LINE, { ...LINE, health: 6.04 }], LINE), true); // the page rounds to one place
  assert.equal(inGame([LINE, { ...LINE, senses: 2 }], LINE), false);
});
const CODE = [...page.matchAll(/<script[^>]*>(.*?)<\/script>/gs)].map(([, code = '']) => code).join('\n');
check('the comment box is there, closed until the page can save, and nothing stored is ever read as markup', () => {
  assert.match(page, /<textarea id="note-text"[^>]* disabled>/);
  assert.match(page, /<form id="note-form" data-rules="abc1234">/);
  assert.match(CODE, /claude\?\.use\('db'\)/);
  assert.match(CODE, /event\.key !== 'Enter' \|\| event\.shiftKey/);
  assert.doesNotMatch(CODE, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|alert\(/);
});
type Kept = { readonly text: string };
// A store that fails with these codes, one after the other, and then works.
const store = (...codes: readonly string[]) => {
  const kept: Kept[] = [];
  const left = [...codes];
  return { kept, doc: { set: async (fields: Readonly<Record<string, unknown>>) => { const code = left.shift(); if (code !== undefined) throw Object.assign(new Error(code), { code }); kept.push({ text: String(fields['text']) }); await Promise.resolve(); } } };
};
check('a comment is tried once more after a hiccup, and a real failure says why', async () => {
  const [fine, hiccup, dead, packed] = [store(), store('unavailable'), store('unavailable', 'unavailable'), store('quota_exceeded')];
  assert.deepEqual([await saveNote(fine.doc, { text: 'a' }), await saveNote(hiccup.doc, { text: 'b' })], [null, null]);
  assert.deepEqual([fine.kept, hiccup.kept], [[{ text: 'a' }], [{ text: 'b' }]]);
  assert.match(await saveNote(dead.doc, { text: 'c' }) ?? '', /reach/);
  assert.match(await saveNote(packed.doc, { text: 'd' }) ?? '', /full/);
  assert.deepEqual([dead.kept, packed.kept], [[], []]);
});
