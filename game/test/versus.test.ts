import assert from 'node:assert/strict';
import { born, purebred } from '../src/rules/creature.ts';
import type { Creature } from '../src/rules/creature.ts';
import { begin, takeTurn } from '../src/rules/fight.ts';
import type { Fight, Plan } from '../src/rules/fight.ts';
import { concentrate } from '../src/rules/focus.ts';
import { roll } from '../src/rules/rng.ts';
import { AREA_IDS, area, STARTERS } from '../src/rules/species.ts';
import type { SpeciesId } from '../src/rules/species.ts';
import { championFrom, creatureOf } from '../src/versus/champion.ts';
import { entrant, mayPlay, mirror, mirrorEvent, playRound, standIn, startDuel, winnerOf } from '../src/versus/duel.ts';
import { check, SEEDS } from './arena.ts';

const pure = (id: SpeciesId): Creature => born(purebred(id), 8);
const plain = (move: Plan['move'], focus = false): Plan => ({ move, aim: 'body', focus });
const bare = ({ you, foe, turn, blow, first }: Fight): object => ({ you, foe, turn, blow, first });

check('a round between players is a turn by the rules, to the last digit, whichever of the two the coin calls you', () => {
  const seen = { straight: 0, turned: 0 };
  for (const seed of SEEDS) {
    const [dice, mine] = [{ seed }, { seed }];
    const fight = startDuel(dice, pure('wolf'), pure('bison'));
    const own = begin(mine, entrant(pure('wolf')), entrant(pure('bison'))); // the rules by themselves, no word of versus/
    const plans = { you: plain('bite', true), foe: plain('leg') };
    const { fight: after, events } = playRound(dice, fight, plans);
    if (roll(mine) < 0.5) {
      const table: Fight = { ...own, you: own.foe, foe: own.you, first: own.first === 'you' ? 'foe' : 'you' };
      concentrate(table.foe, 'bite');
      table.intent = { ...plans.you, shown: 'bite' };
      const told = takeTurn(mine, table, plans.foe);
      assert.deepEqual([bare(mirror(after)), events.map(mirrorEvent).map((each) => Object.assign({}, each, { after: bare(each.after) }))], [bare(table), told.map((each) => Object.assign({}, each, { after: bare(each.after) }))]);
      seen.turned += 1;
    } else {
      own.intent = { ...plans.foe, shown: 'leg' };
      const told = takeTurn(mine, own, plans.you);
      assert.deepEqual([bare(after), events.map((each) => Object.assign({}, each, { after: bare(each.after) }))], [bare(own), told.map((each) => Object.assign({}, each, { after: bare(each.after) }))]);
      seen.straight += 1;
    }
    assert.equal(dice.seed, mine.seed);
  }
  assert.ok(seen.straight > 20 && seen.turned > 20, JSON.stringify(seen));
});
check('nobody is told what the other one plans, not even afterwards', () => {
  for (const seed of SEEDS.slice(0, 20)) { // whichever of the two the coin calls you
    const dice = { seed };
    const fight = startDuel(dice, pure('wolf'), pure('bison'));
    const { fight: after, events } = playRound(dice, fight, { you: plain('leg'), foe: plain('guard') });
    assert.deepEqual([...new Set([fight, after, ...events.map((each) => each.after)].map(({ intent }) => JSON.stringify(intent)))], ['{"move":"bite","shown":"bite","aim":"body","focus":false}']);
  }
});
check('what frightens an enemy at the start frightens a player too, on either side', () => {
  const devil = born({ ...purebred('goat'), body: 'sable', tail: 'sable' }, 8);
  assert.equal(devil.secret, 'devil');
  const [one, two] = [startDuel({ seed: 1 }, devil, pure('dog')), startDuel({ seed: 1 }, pure('dog'), devil)];
  assert.deepEqual([one.you.status.fear, one.foe.status.fear, two.you.status.fear, two.foe.status.fear].map((turns) => turns > 0), [false, true, true, false]);
});
check('as fast as each other, each goes first about half the time', () => {
  const firsts = SEEDS.map((seed) => {
    const dice = { seed };
    return playRound(dice, startDuel(dice, pure('wolf'), pure('wolf')), { you: plain('bite'), foe: plain('bite') }).fight.first;
  });
  const mine = firsts.filter((side) => side === 'you').length;
  assert.ok(mine > SEEDS.length * 0.35 && mine < SEEDS.length * 0.65, String(mine));
});
check('focus counts for both players', () => {
  const dice = { seed: 3 };
  const fight = startDuel(dice, pure('wolf'), pure('bison'));
  const { fight: after } = playRound(dice, fight, { you: plain('bite', true), foe: plain('bite', true) });
  assert.deepEqual([after.you.focus, after.foe.focus], [fight.you.focus - 1, fight.foe.focus - 1]);
});
check('a capybara fights back, on either side', () => {
  for (const [you, foe] of [['capybara', 'dog'], ['dog', 'capybara']] as const) {
    for (const seed of SEEDS.slice(0, 20)) {
      const dice = { seed };
      const { events } = playRound(dice, startDuel(dice, pure(you), pure(foe)), { you: plain('leg'), foe: plain('leg') });
      assert.deepEqual(events.flatMap((each) => (each.kind === 'move' ? [each.by] : [])).toSorted(), ['foe', 'you'], `${you} ${foe} ${seed}`);
    }
  }
});
check('whoever comes in is whole, has a last stand and no other way out', () => {
  for (const id of ['cat', 'opossum', 'dog'] as const) {
    const { hp, parts, last, ruse, rank } = entrant(pure(id));
    assert.deepEqual([hp, Object.values(parts), ruse, rank], [1, [1, 1, 1, 1], 0, 'player']);
    assert.ok(last >= 1, id);
  }
});
check('a move is only allowed if the game would offer it, on either side', () => {
  const fight = startDuel({ seed: 1 }, pure('wolf'), pure('bison'));
  for (const side of ['you', 'foe'] as const) {
    assert.ok(mayPlay(fight, side, plain('bite', true)));
    assert.ok(!mayPlay(fight, side, plain('guard', true))); // no focus on a guard
    assert.ok(!mayPlay({ ...fight, [side]: { ...fight[side], charge: { ...fight[side].charge, special: 1 } } }, side, plain('special'))); // not charged yet
    assert.ok(!mayPlay({ ...fight, [side]: { ...fight[side], focus: 0 } }, side, plain('bite', true)));
  }
});
check('the computer plays a whole fight in place of anybody, by moves that are allowed, and somebody wins', () => {
  const all: readonly SpeciesId[] = [STARTERS, ...AREA_IDS.map((id) => area(id).prey), AREA_IDS.map((id) => area(id).boss)].flat();
  for (const [i, id] of all.entries()) {
    const dice = { seed: i + 1 };
    let fight = startDuel(dice, pure(id), pure(all[(i * 7 + 3) % all.length] ?? 'dog'));
    while (winnerOf(fight) === null && fight.turn < 200) {
      const plans = { you: standIn(dice, fight, 'you'), foe: standIn(dice, fight, 'foe') };
      for (const side of ['you', 'foe'] as const) assert.ok(mayPlay(fight, side, plans[side]), `${id} ${JSON.stringify(plans)}`);
      ({ fight } = playRound(dice, fight, plans));
    }
    assert.notEqual(winnerOf(fight), null, id);
  }
});
check('a kept animal comes back exactly as it was, and what the rules do not know is refused or left out', () => {
  const kept = { key: 'k1', name: 'bruno', level: 6, genome: { ...purebred('wolf'), body: 'boar' as const }, mutations: ['club' as const], xp: { bite: 9, leg: 2, body: 0, call: 1, special: 0, guard: 4 }, meals: 7 };
  const back = championFrom(JSON.parse(JSON.stringify(kept)));
  assert.deepEqual(back, kept);
  const { xp, meals, mutations } = creatureOf(back);
  assert.deepEqual([xp, meals, mutations], [kept.xp, 7, ['club']]);
  assert.equal(championFrom({ ...kept, genome: { ...kept.genome, head: 'unicorn' } }), null);
  assert.deepEqual(championFrom({ ...kept, mutations: ['club', 'wings of steel'] })?.mutations, ['club']);
  for (const bad of [null, 'x', [], {}, { ...kept, meals: -1 }, { ...kept, name: 5 }]) assert.equal(championFrom(bad), null);
});
