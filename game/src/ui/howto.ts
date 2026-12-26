import { RULES } from '../rules/balance.ts';
import { CARRIES } from '../rules/crossing.ts';
import { BASICS, CALLS, PARTS, SLOTS } from '../rules/moves.ts';
import type { Move } from '../rules/moves.ts';
import { CROSSING } from './news.ts';
import { born, moveOf, purebred, statOf } from '../rules/creature.ts';
import { fighter } from '../rules/fight.ts';
import { strength } from '../rules/force.ts';
import { levelIn, newRun } from '../rules/run.ts';
import { AREA_IDS } from '../rules/species.ts';
import type { Stat } from '../rules/species.ts';
import { chip } from './page.ts';
import type { CardText, Page, Showing } from './page.ts';
import type { Widget } from './widgets.ts';

// How to play, on a few sheets. A new player sees them once by themselves; after that they wait on the start screen and in the settings.
export type Lesson = Stat | 'turn' | 'charge' | 'guard' | 'watch' | 'card' | 'aim' | 'focus' | 'level' | 'moves' | 'broken' | 'status' | 'more' | 'stand' | 'spoils' | 'retreat' | 'dna' | 'death' | 'goal' | 'pods' | 'parts' | 'gift' | 'limit';
type Note = { readonly lesson: Lesson; readonly title: string; readonly words: string };
type Sheet = { readonly title: string; readonly notes: readonly Note[] };

const percent = (share: number): string => `${Math.round(share * 100)}%`;
const points = (share: number): string => String(Math.round(share * 1000) / 10); // of the 100 health every animal has: 1.5 stays 1.5
const many = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;
const listed = (all: readonly (number | string)[]): string => `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`;

// What a fourth point changes about a bite, worked out by the rules themselves.
const fourth = (name: 'health' | 'attack' | 'defense'): string => {
  const bite = (value: number): number => {
    const [me, them] = [fighter(born(purebred('dog')), 'player'), fighter(born(purebred('dog')), 'player')];
    const who = name === 'attack' ? me : them;
    who.mods[name] = value - statOf(who.creature, name);
    const move = moveOf(me.creature, 'bite');
    return move === null ? 0 : strength(me, them, 'bite', move);
  };
  return percent(Math.abs(bite(4) / bite(3) - 1));
};
// How much more an attack does at this charge than at the charge a fight starts with.
const fuller = (charge: number): string => percent((RULES.chargeBase + RULES.chargeStep * charge) / (RULES.chargeBase + RULES.chargeStep * RULES.start) - 1);
// The level an animal has when every boss is beaten.
const topLevel = (): number => {
  const run = newRun({ seed: 1 }, []);
  for (const id of AREA_IDS) run.beaten[id] = 2;
  return levelIn(run);
};
// How far a call moves a stat: the same for every call there is.
const pushOf = (call: Move): number[] => Object.values({ ...call.sap, ...call.lift }).map(Math.abs);
export const callStep = (): number => Math.max(...Object.values(CALLS).flatMap(pushOf));

// Plain sentences for somebody who has never played. Every number in them comes from the rules, asked for again each time, so none can go stale.
const fight = (): Sheet => ({ title: 'A fight', notes: [
  { lesson: 'turn', title: 'Every turn', words: 'You and the enemy each pick one move: a bite, a leg attack, a body attack, a call or a guard. Some abilities are a move too. A guard always goes first. Then the animal with more speed goes first, unless a move says it goes first or last.' },
  { lesson: 'charge', title: 'Charge', words: `The ${RULES.full} bars on a move are its charge. The move you use drops to 1, and the others gain 1. In a new fight your three basic attacks have ${RULES.start - RULES.apart}, ${RULES.start} and ${RULES.start + RULES.apart} charge, in random order. Other moves have ${RULES.start}. With ${RULES.full} bars, an attack does ${fuller(RULES.full)} more damage than with ${RULES.start}. Some attacks poison or stun once the bars reach the flag.` },
  { lesson: 'guard', title: 'Guard', words: `If your guard has at least as much charge as the attack, you take no damage. You also get 1 focus, and your other moves gain ${RULES.counter} extra charge. If your guard has less, you take ${percent(RULES.through)} of the damage. A few moves go through guards.` },
  { lesson: 'watch', title: 'Watch the enemy', words: `The way the enemy stands shows its next move. A low head with open jaws means it will bite. Leaning back means it will guard. A boss sometimes shows the wrong move to fool you. The enemy has charge too, but you can't see it: one of its attacks starts with ${RULES.start + RULES.apart}.` },
] });
const attacks = (): Sheet => {
  const focused = Math.min(RULES.full, RULES.start + RULES.focusCharge);
  const steps = RULES.kills.map((kills, i) => kills - (RULES.kills[i - 1] ?? 0));
  const body = RULES.hit;
  return { title: 'Your attacks', notes: [
    { lesson: 'card', title: 'The numbers on an attack', words: `The big number is the attack's power. It goes up with the attack's level, its bars and your focus. The percentage is your chance to hit this enemy, unless it hides. A full charge of ${RULES.full} bars adds ${percent(RULES.fullAim)} to it. If you miss, the attack does nothing. Each hit does between ${percent(RULES.spread.least)} and ${percent(RULES.spread.most)} of its full damage.` },
    { lesson: 'aim', title: 'Where to hit', words: `Hitting the body takes the most health. If that is ${points(body)}, the same hit on the head, legs or tail takes ${points(body * RULES.aimed)} health and ${percent(body * RULES.part)} of that part's bar. A part works as well as ever until it breaks. If you go first and break the part the enemy is about to use, its move fails. The next page says what a broken part does.` },
    { lesson: 'focus', title: 'Focus', words: `Focus gives the move you pick ${RULES.focusCharge} more charge that turn, but not your guard. From ${RULES.start} bars to ${focused} is ${fuller(focused)} more damage. The extra bars count for a status flag and against the enemy's guard too, and ${RULES.full} bars add ${percent(RULES.fullAim)} to your chance to hit. You get ${RULES.focus} focus for a whole area, and 1 back when your guard stops an attack.` },
    { lesson: 'level', title: 'Attacks level up', words: `When you win a fight, the last attack you hit with gets a skull. It needs ${many(steps[0] ?? 0, 'skull')} to reach level 2. The next levels need ${listed(steps.slice(1))} more. Each level adds ${percent(RULES.level)} damage, and most attacks get a new name. Level ${RULES.kills.length + 1} is the highest.` },
  ] };
};
// What a broken part costs, part by part: the stats it carries and the attack made with it.
const HALVED: Readonly<Record<'head' | 'legs' | 'tail', string>> = {
  head: 'For the head that means senses, the damage of a bite, and the attack stat in other attacks.',
  legs: 'For the legs it means speed and the damage of a leg attack.',
  tail: 'For the tail it means dodge.',
};
const more = (): Sheet => {
  const { bleed, blind, fear, rage } = RULES.lastsFor;
  const half = percent(RULES.broken);
  const { bite, leg, body } = RULES.aim;
  return { title: 'More about a fight', notes: [
    { lesson: 'moves', title: 'Your moves', words: `If your senses equal the enemy's dodge, a bite hits ${percent(bite)} of the time, a leg attack ${percent(leg)} and a body attack ${percent(body)}. A body attack that hits also takes ${BASICS.body.drain} charge from each of the enemy's moves. A call does no damage: it changes a stat by ${callStep()} until the fight ends, and by no more than ${RULES.shift} in all. An ability that is a move needs ${RULES.specialCharge} bars before you can use it.` },
    { lesson: 'broken', title: 'Broken parts', words: `A part with an empty bar is broken, and works at ${half} until you mend it at home for ${RULES.mend.cost} DNA. ${HALVED.head} ${HALVED.legs} ${HALVED.tail} An ability that is an attack does ${half} of its damage too when its part is broken. The body cannot break.` },
    { lesson: 'status', title: 'Statuses', words: `Some moves give a status once their bars reach the flag. Bleed takes ${points(RULES.bleed)} health at the end of each turn, for ${many(bleed, 'turn')}. Poison takes ${points(RULES.poison)} health each turn until the fight ends. Stun takes away the next move, which keeps its charge.` },
    { lesson: 'more', title: 'More statuses', words: `Blind lasts ${many(blind, 'turn')}: attacks hit half as often, cannot be aimed and are never critical. Fear lasts ${many(fear, 'turn')}: every move loses 1 charge each turn instead of gaining 1. Rage lasts ${many(rage, 'turn')}: attacks do ${percent(RULES.rage - 1)} more damage, but the animal cannot guard.` },
    { lesson: 'stand', title: 'Last stand', words: `The first time in a life that you would die, you keep 1 health instead. That is your last stand. Bosses have one too. Once the areas have mutated, ${RULES.rally.cost} DNA at home brings yours back, once in each life. Your health and your parts stay as they are from one fight to the next.` },
  ] };
};
const stats = (): Sheet => ({ title: 'Your six stats', notes: [
  { lesson: 'health', title: 'Health', words: `Every animal has 100 health. The more of this stat you have, the less health each hit takes. With 4 instead of 3, a hit takes ${fourth('health')} less.` },
  { lesson: 'attack', title: 'Attack', words: `This is how hard your attacks hit. With 4 instead of 3, they do ${fourth('attack')} more damage.` },
  { lesson: 'defense', title: 'Defense', words: `This is how well you are protected. With 4 instead of 3, a hit does ${fourth('defense')} less damage. Claws ignore ${percent(BASICS.claw.raw)} of your defense.` },
  { lesson: 'speed', title: 'Speed', words: 'The animal with more speed goes first. If you both have the same speed, you go first.' },
  { lesson: 'dodge', title: 'Dodge', words: `This is how often attacks miss you. Each point takes ${percent(RULES.aimStep)} off the enemy's chance to hit you, but it never goes below ${percent(RULES.leastHit)} unless the enemy is blind.` },
  { lesson: 'senses', title: 'Senses', words: `Each point of senses adds ${percent(RULES.aimStep)} to your chance to hit. Your chance of a critical hit is ${percent(RULES.luck)}, plus ${percent(RULES.keen)} for each point of senses, plus whatever senses push your chance to hit above 100%. It stops at ${percent(RULES.luckMost)}. A critical hit does ${RULES.critical} times the damage.` },
] });
const between = (): Sheet => {
  const { cost, more: dearer, amount } = RULES.heal;
  const areas = AREA_IDS.length;
  return { title: 'Between fights', notes: [
    { lesson: 'spoils', title: 'After a win', words: `Pick one. Lick wounds gives back ${percent(RULES.lick)} of your full health and ${percent(RULES.lick)} of every hurt part, but a broken part stays broken. Feast gives ${RULES.feast} DNA, but each fight of an area feeds you only once until its boss is beaten. Stalk starts all your moves with ${RULES.stalk} more charge in the next fight. Retreat takes you home.` },
    { lesson: 'retreat', title: 'Going home', words: 'You can retreat after a win, or flee in the middle of any fight, even from a boss. Either way you keep your DNA. If you flee, the enemy first uses its best attack that is ready, and it is still there when you come back. The area then starts again at its first fight, against other animals but the same boss.' },
    { lesson: 'dna', title: 'DNA', words: `At home, ${cost} DNA gives back ${percent(amount)} of your full health and ${percent(amount)} of every hurt part. Each heal costs ${dearer} more than the one before, until you beat a boss. Mending a broken part costs ${RULES.mend.cost} DNA. Your first mutation costs ${RULES.mutate[0]} DNA, and the next ones ${listed(RULES.mutate.slice(1))}. You can have one each for your ${listed(SLOTS)}. Beating a boss gives ${RULES.bossDna} DNA.` },
    { lesson: 'death', title: 'Dying', words: `You have one life. When you die you start again with a new animal, and your DNA, mutations, attack levels and beaten areas are gone. You can also start as an animal with a star, or one you beat in that life before the areas mutated. Your old body stays where you died. Beat the animal that killed you there to get ${RULES.body} DNA, and one of your old mutations if you had any.` },
    { lesson: 'goal', title: 'The goal', words: `Each of the ${areas} areas has three animals and then a boss. Beat all ${areas} bosses, in any order. Each boss you beat raises your level by 1, up to ${topLevel()}: that is the level of each enemy's best attack. Then every area mutates, with a new boss in each. One area gets the name of its boss and stays shut until you have beaten the other ${areas - 1}. Beat that boss to win: the animals you won with get a star.` },
  ] };
};
// Which part brings which stats, out of the rules: "The head brings attack and senses, ...".
const carried = (): string => {
  const shares = PARTS.map((part, i) => `the ${part}${i === 0 ? ' brings' : ''} ${CARRIES[part].join(' and ')}`);
  return `T${shares.slice(1, -1).reduce((all, share) => `${all}, ${share}`, shares[0] ?? '').slice(1)} and ${shares.at(-1) ?? ''}.`;
};
const union = (): Sheet => ({ title: `The lab and the ${CROSSING}`, notes: [
  { lesson: 'pods', title: 'Two animals in one', words: `The ${CROSSING} button on the start page takes you to the lab. Put an animal in each pod. Then choose which one gives the head, the body, the legs and the tail. Each must give at least one part. Press ${CROSSING} to make the new animal, then begin.` },
  { lesson: 'parts', title: 'What each part brings', words: `${carried()} The head also gives the call, and the legs the leg attack. The hexagon in the middle shows the numbers of the new animal.` },
  { lesson: 'gift', title: 'One ability', words: 'You choose the ability of one parent. If it is a move, the new animal needs the part that does it. One ability can never be passed on, and its text says so. Some pairs make a special animal. It has its own numbers and its own ability, whichever parts you choose.' },
  { lesson: 'limit', title: 'Too many points', words: `A new animal can hold ${RULES.cap} points in all. If its six numbers add up to more, the highest one loses points, one at a time, until they fit. The loss is shown in red.` },
] });
// The lab has a page of its own, behind the button there. The others do not mention it.
export type About = 'game' | 'lab';
export const sheets = (about: About): readonly Sheet[] => (about === 'lab' ? [union()] : [fight(), attacks(), more(), stats(), between()]);

export const howtoCard: CardText = { icon: 'paw', title: 'how to play', press: { kind: 'desk', to: 'howto' } };
const SHUT = { kind: 'desk', to: 'shut' } as const;
// A click anywhere goes on to the next sheet, and the last one closes. The arrow keys turn the sheets, Escape closes them.
const turning = (at: number, count: number): Widget[] => {
  const last = at === count - 1;
  const arrow = (x: number, title: '<' | '>', to: number): Widget => chip([x, 248, 62, 19], { title, kin: to < at ? 'leaf back' : 'leaf on', label: `${to < at ? 'previous' : 'next'} page`, press: { kind: 'sheet', at: to } });
  return [
    { kind: 'spot', box: [0, 0, 480, 270], label: last ? 'done' : 'go on', hint: '', press: last ? SHUT : { kind: 'sheet', at: at + 1 }, on: false },
    ...(at === 0 ? [] : [arrow(10, '<', at - 1)]),
    last ? chip([408, 248, 62, 19], { title: 'done', kin: 'done', press: SHUT }) : arrow(408, '>', at + 1),
    chip([446, 3, 24, 16], { title: 'x', kin: 'close', label: 'close', press: SHUT }),
  ];
};
// Everything on a sheet is read aloud too.
export const howtoPage = ({ home = 'farm' }: Showing, at: number, about: About): Page => {
  const all = sheets(about);
  const { title, notes } = all[at] ?? fight();
  return {
    place: 'how to play', step: 0, scene: home, zoom: 1, beasts: [],
    alt: [`How to play${all.length > 1 ? `, ${at + 1} of ${all.length}` : ''}. ${title}.`, ...notes.map((note) => `${note.title}: ${note.words}`)].join(' '),
    widgets: [{ kind: 'sheet', at, about }, ...turning(at, all.length)],
  };
};
