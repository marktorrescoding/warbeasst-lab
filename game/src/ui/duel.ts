import { geneOf, woundsOf } from '../art/animal.ts';
import { moveOf, movesOf, perk, statOf, titleOf } from '../rules/creature.ts';
import { canAim } from '../rules/aim.ts';
import { isCalm } from '../rules/mind.ts';
import { standsOf } from '../rules/lives.ts';
import type { Fight, Fighter, Plan, Side } from '../rules/fight.ts';
import { canFocus, concentrate } from '../rules/focus.ts';
import { levelIn, options } from '../rules/game.ts';
import type { Action, Game } from '../rules/game.ts';
import { RULES } from '../rules/balance.ts';
import { PARTS, TELLS } from '../rules/moves.ts';
import type { MoveId, Part } from '../rules/moves.ts';
import { abilityOf } from './ability.ts';
import type { Beast } from './beast.ts';
import { arrowOver, barsFor } from './partbars.ts';
import { placeOf } from './placing.ts';
import { FIELD, pivot, standFor, toScreen, zoomFor } from './camera.ts';
import type { Stand } from './camera.ts';
import { tagsOf } from './tags.ts';
import { livesSpots } from './lives.ts';
import { WORLD } from '../places/plot.ts';
import { poseFor } from './motion.ts';
import type { Doing } from './motion.ts';
import { hides } from './reach.ts';
import { motionAt } from './motions.ts';
import { oddsOf } from '../rules/aim.ts';
import { damageIn, effectsFor, hintFor, killsFor, levelShown, oddsIn, powerShown } from './facts.ts';
import type { Effect } from './facts.ts';
import { points } from './points.ts';
import { remainsIn } from './remains.ts';
import { moodAt } from './death.ts';
import type { Death } from './death.ts';
import { shownMoods } from './moods.ts';
import { act, cards, chip, whereabouts } from './page.ts';
import type { At, CardText, Choice, Page, Showing, Versus } from './page.ts';
import type { Press, Widget } from './widgets.ts';

// ---------- the fight ----------
const MOVE_ICONS: readonly MoveId[] = ['bite', 'leg', 'body', 'call', 'special', 'guard'];
const planFor = (id: MoveId, { aim, focus }: Choice, { you, foe }: Fight): Plan =>
  ({ move: id, aim: canAim(you, foe, id) ? aim : 'body', focus: focus && canFocus(you, id) });

const focused = (you: Fighter, id: MoveId): number => {
  const dream = structuredClone(you);
  concentrate(dream, id);
  return dream.charge[id];
};

const RAGING: Effect = { word: 'raging', status: null, needs: 0 };
// What works once per fight and has had its turn: its charge comes back like any other, but would only promise something.
const isUsed = ({ creature, spent }: Fighter, id: MoveId): boolean => id === 'special' && spent && moveOf(creature, id)?.once === 1;
const usedCard = (you: Fighter, id: MoveId): CardText => ({
  icon: id, title: moveOf(you.creature, id)?.name ?? id, note: '', pips: [0, RULES.full, 0], press: null, move: id,
  level: levelShown(you.creature, id), effects: [{ word: 'used', status: null, needs: 0 }], kills: killsFor(you.creature, id), hint: 'works once per fight, and you have used it',
});
const UNFOCUSED = 'focus does not work on a guard. You guard without it, and it costs you nothing';
// The chances and the damage first, then what it does. With focus on, a guard says instead why it gets none.
const hintOf = (fight: Fight, plan: Plan, isOn: boolean): string =>
  (isOn && plan.move === 'guard' && fight.you.status.rage === 0 ? UNFOCUSED : oddsIn(fight, plan) + damageIn(fight, plan) + hintFor(fight, plan.move));
const moveCard = (allowed: readonly Action[], fight: Fight, choice: Choice, id: MoveId): CardText => {
  const { you } = fight;
  if (isUsed(you, id)) return usedCard(you, id);
  const move = moveOf(you.creature, id);
  const plan = planFor(id, choice, fight);
  const action = allowed.find((each) => each.do === 'turn' && each.plan.move === id && each.plan.aim === plan.aim && each.plan.focus === plan.focus);
  const charge = you.charge[id];
  const extra = plan.focus ? focused(you, id) - charge : 0; // what focus adds shows on the card before you spend it
  return {
    icon: id, title: move?.name ?? id, note: powerShown(you, plan), pips: [charge, RULES.full, extra], press: act(action),
    level: levelShown(you.creature, id), effects: id === 'guard' && you.status.rage > 0 ? [RAGING] : effectsFor(fight, id), kills: killsFor(you.creature, id), move: id, hint: hintOf(fight, plan, choice.focus), odds: oddsOf(fight, 'you', plan),
  };
};

const mannerOf = ({ foe, intent: { shown } }: Fight): { readonly doing: Doing; readonly words: string } =>
  (isCalm(foe) ? { doing: { kind: 'waiting' }, words: 'just sitting there' } : { doing: { kind: 'threatening', motion: motionAt(foe.creature, shown, foe.charge[shown]) }, words: TELLS[shown] });

// Each part of the enemy can be pressed where it is on the screen. Parts close together get smaller buttons, so none hides another.
type Point = readonly [number, number];
const ROOM = { least: 9, most: 26 };
export const aimBoxes = ({ foe: { x, reach } }: Pick<Stand, 'foe'>, zoom: number, turned: boolean): Readonly<Record<Part, readonly [number, number, number, number]>> => {
  const across = (part: Part): number => (turned ? x - pivot(reach, 1) + reach.spots[part][0] : x - reach.spots[part][0]);
  const at = (part: Part): Point => toScreen([across(part), WORLD.floor - reach.spots[part][1]], zoom);
  const box = (part: Part): readonly [number, number, number, number] => {
    const [cx, cy] = at(part);
    const nearest = Math.min(...PARTS.filter((other) => other !== part).map((other) => Math.max(Math.abs(at(other)[0] - cx), Math.abs(at(other)[1] - cy))));
    const half = Math.max(ROOM.least, Math.min(ROOM.most, nearest / 2));
    const left = Math.min(FIELD.x + FIELD.w - half * 2, Math.max(FIELD.x, cx - half));
    return [Math.round(left), Math.round(Math.max(62, cy - half)), Math.round(half * 2), Math.round(half * 2)];
  };
  return { head: box('head'), body: box('body'), legs: box('legs'), tail: box('tail') };
};

// How much is left, as dots. A minotaur has no dots: it pays in blood.
const focusAdds = (you: Fighter, id: MoveId): number => {
  const dream = structuredClone(you);
  dream.charge[id] = 0;
  concentrate(dream, id);
  return dream.charge[id];
};
const focusLeft = (you: Fighter, isAlone: boolean): Pick<Parameters<typeof chip>[1], 'left' | 'label' | 'hint'> => {
  const { creature, focus } = you;
  if (perk(creature, 'blood focus') > 0) return { label: 'focus', hint: `attacks only: costs ${points(RULES.blood)} health, fills the charge and enrages you` };
  const praised = RULES.praise * perk(creature, 'good boy');
  const lasts = perk(creature, 'good boy') > 0 ? 'full again every fight' : `has to last the whole ${isAlone ? 'fight' : 'area'}`;
  return { left: [focus, RULES.focus], label: `focus, ${focus} of ${RULES.focus} left`, hint: `+${focusAdds(you, 'bite')} charge, not on a guard;${praised > 0 ? ` heals ${points(praised)};` : ''} a full charge hits more often - ${lasts}` };
};

// Nothing it has can be aimed: it is blinded, or stripes dazzle it. Then only the body is there to pick.
const aimless = ({ you, foe }: Fight): boolean => !(['bite', 'leg', 'body', 'special'] as const).some((id) => canAim(you, foe, id));
const aimedAt = (fight: Fight, { aim }: Choice): Part => (aimless(fight) ? 'body' : aim);
const aimAt = (part: Part, fight: Fight): Press | null => (part !== 'body' && aimless(fight) ? null : { kind: 'aim', part });
// The way out: from an enemy of the game, or from another player.
const fleeing = (game: Game, you: Fighter): Parameters<typeof chip>[1] =>
  ({ title: 'flee', cover: { leaving: you }, hint: 'it uses its best ready attack first, and waits here for you', press: act(options(game).find((action) => action.do === 'flee')) });
const leaving = (you: Fighter): Parameters<typeof chip>[1] =>
  ({ title: 'leave', cover: { leaving: you }, hint: 'the computer fights on in your place, and you see no more of it', press: { kind: 'online', what: { do: 'leave' } } });
const controls = (game: Game, fight: Fight, choice: Choice, { boxes, versus }: { readonly boxes: ReturnType<typeof aimBoxes>; readonly versus: Versus | undefined }): Widget[] => {
  const { you, foe } = fight;
  const aimed = aimedAt(fight, choice);
  return [
    chip([110, 246, 62, 20], { title: 'focus', kin: 'focus', on: choice.focus && canFocus(you, 'bite'), press: canFocus(you, 'bite') ? { kind: 'focus' } : null, ...focusLeft(you, versus !== undefined) }),
    chip([175, 246, 58, 20], versus === undefined ? fleeing(game, you) : leaving(you)),
    ...PARTS.map((part, i) => chip([298 + i * 44, 246, 42, 20], { title: part, on: aimed === part, meter: part === 'body' ? foe.hp : foe.parts[part], press: aimAt(part, fight), hint: part !== 'body' && aimless(fight) ? 'you cannot aim now' : '' })),
    ...PARTS.map((part): Widget => ({ kind: 'spot', box: boxes[part], label: `aim at its ${part}`, hint: '', press: aimAt(part, fight), on: aimed === part })),
  ];
};

// Pointing at the name or the heart on a plate, or at a label under it, says what it is.
const signs = (x: number, fighter: Fighter, enemy: Fighter, found: Game['found']): Widget[] => [
  { box: [x + 3, 26, 62, 11], hint: abilityOf(fighter.creature, found) } as const,
  ...(standsOf(fighter.creature, fighter.rank) === 0 ? [] : [{ box: [x + 114, 25, 15, 12], hint: 'last stand: survives one killing blow' } as const]), ...tagsOf(fighter, x, enemy),
].map(({ box, hint }): Widget => ({ kind: 'spot', box, label: '', hint, press: null, on: false })).concat(livesSpots(fighter, x));

type Cast = { readonly stand: Stand; readonly doing: Readonly<Record<Side, Doing>>; readonly marks: Readonly<Record<Side, Part | null>>; readonly glint: boolean; readonly dark?: number; readonly arrow?: Beast['arrow'] };
const STILL: ReadonlySet<Doing['kind']> = new Set(['waiting', 'threatening']);
// Killed, you sink into the dark red; the killer is only a black shape.
const NIGHT = { you: { colour: [70, 20, 26], amount: 0.55 }, foe: { colour: [12, 7, 16], amount: 0.96 } } as const;
// Fear shows as a tremble of one pixel, only while it stands waiting, so it is never mistaken for a stance.
const tremble = (fear: number, { doing, calm, tick }: Showing): number => Number(fear > 0 && doing === null && !calm && tick % 4 === 0);
const other = (side: Side): Side => (side === 'you' ? 'foe' : 'you');
// Whoever strikes is in front, unless it would hide the other.
const inOrder = (fight: Fight, stand: Stand, doing: Cast['doing']): readonly Side[] => {
  const by = doing.you.kind === 'acting' ? 'you' : 'foe';
  const does = doing[by];
  const hidden = does.kind === 'acting' && does.blow !== undefined && hides({ stand, by, gene: geneOf(fight[by].creature), target: geneOf(fight[other(by)].creature), ...does.blow }, does.motion);
  return hidden ? [by, other(by)] : [other(by), by];
};
const beastsIn = (fight: Fight, { stand, doing, marks, glint, arrow = null, dark = 0 }: Cast, showing: Showing): Beast[] =>
  inOrder(fight, stand, doing).map((side) => {
    const { growth } = stand[side];
    const { tick, flash } = showing;
    const { creature, status } = fight[side];
    const { x, stage } = placeOf({ fight, stand, doing, tick }, side);
    return {
      x: x + tremble(status.fear, showing), growth, creature, broken: woundsOf(fight[side]), lunge: stand.lunge, flip: side === 'foe', flash: flash === side,
      stage: { ...stage, shed: showing.shed?.[side] ?? 1 }, mark: marks[side], arrow: side === 'you' ? arrow : null, glint: glint && side === 'foe',
      down: doing[side].kind === 'fallen', moods: dark === 0 && STILL.has(doing[side].kind) ? shownMoods(status, tick) : [], shade: dark > 0 ? { ...NIGHT[side], amount: NIGHT[side].amount * dark } : null,
    };
  });

// Another player keeps their plan to themselves: their animal only stands there.
const readFoe = (fight: Fight, versus: Versus | undefined): ReturnType<typeof mannerOf> & { readonly aim: Part | null; readonly glint: boolean } => {
  if (versus !== undefined) return { doing: { kind: 'waiting' }, words: 'standing there', aim: null, glint: false };
  const { intent } = fight;
  return { ...mannerOf(fight), aim: seesAim(fight) ? intent.aim : null, glint: intent.shown !== intent.move };
};
const labelOf = (side: Side, level: number, versus: Versus | undefined): Pick<Extract<Widget, { kind: 'plate' }>, 'level' | 'name'> => (versus === undefined ? { level } : { level: versus.levels[side], name: versus.names[side] });
const platesFor = ({ you, foe }: Fight, level: number, { compare }: Choice, versus: Versus | undefined): Widget[] => [
  { kind: 'plate', x: 118, fighter: you, ...labelOf('you', level, versus) }, { kind: 'plate', x: 336, fighter: foe, ...labelOf('foe', level, versus) },
  chip([273, 25, 40, 22], { title: '', kin: 'compare', icon: 'compare', label: '', hint: 'compare stats', on: compare, press: { kind: 'compare' } }),
];
const cardsFor = (game: Game, fight: Fight, choice: Choice, { doing, versus }: Showing): CardText[] => {
  const allowed = doing === null && versus?.waits !== true ? options(game) : [];
  const list = MOVE_ICONS.filter((id) => movesOf(fight.you.creature).includes(id)).map((id) => moveCard(allowed, fight, choice, id));
  return versus === undefined ? list : list.map((card): CardText => Object.assign(card, { kills: [0, 0] })); // nobody learns anything here
};

const captionIn = ({ caption, versus, doing }: Showing): string => (caption === '' && doing === null ? versus?.words ?? '' : caption);
const whereIn = (scene: At<'fight'>, versus: Versus | undefined): ReturnType<typeof whereabouts> => (versus === undefined ? whereabouts(scene) : { ...whereabouts(scene), place: versus.place, step: 0 });
const seesAim = ({ you, foe }: Fight): boolean => statOf(you.creature, 'senses') >= statOf(foe.creature, 'senses');
export const fightPage = (game: Game, scene: At<'fight'>, choice: Choice, showing: Showing): Page => {
  const { run, fight } = scene;
  const { you, foe } = fight;
  const { versus, doing } = showing;
  const idle = doing === null;
  const caption = captionIn(showing);
  const manner = readFoe(fight, versus);
  const stand = standFor(fight);
  const zoom = zoomFor(stand, showing.dots);
  const cast: Cast = {
    stand, doing: doing ?? { you: { kind: 'waiting' }, foe: manner.doing },
    marks: { you: idle ? manner.aim : null, foe: idle ? aimedAt(fight, choice) : null }, glint: idle && manner.glint,
  };
  const boxes = aimBoxes(stand, zoom, poseFor(manner.doing, 1, 0, 0).turned);
  const plates = platesFor(fight, levelIn(run), choice, versus);
  const bars = barsFor({ fight, stand, zoom }, plates, showing, choice);
  return {
    ...whereIn(scene, versus), zoom, beasts: beastsIn(fight, { ...cast, arrow: arrowOver(bars, cast.marks.you, zoom) }, showing), remains: remainsIn(game.grave, scene.hunt, stand),
    alt: `${titleOf(foe.creature)}, ${manner.words}. You have ${points(you.hp)} health, it has ${points(foe.hp)}. ${caption}`,
    widgets: [
      ...cards(cardsFor(game, fight, choice, showing)), ...bars, ...plates,
      ...signs(118, you, foe, game.found), ...signs(336, foe, you, game.found),
      ...(choice.compare && idle ? [{ kind: 'chart', x: 292, y: 93, animals: [you, foe] } as const] : []),
      { kind: 'words', x: 292, y: 230, words: caption },
      ...(idle ? controls(game, fight, choice, { boxes, versus }) : []),
    ],
  };
};

// ---------- the end ----------
export const deathPage = ({ scene, grave, frame }: Death, showing: Showing): Page => {
  const { fight } = scene;
  const stand = standFor(fight);
  const cast: Cast = { stand, doing: { you: { kind: 'fallen' }, foe: { kind: 'waiting' } }, marks: { you: null, foe: null }, glint: false, dark: moodAt(frame, showing.calm).dark };
  return {
    ...whereabouts(scene), zoom: zoomFor(stand, showing.dots), alt: 'extinct',
    beasts: beastsIn(fight, cast, showing), remains: remainsIn(grave, scene.hunt, stand),
    widgets: [{ kind: 'spot', box: [0, 0, 480, 270], label: 'go on', hint: '', press: { kind: 'skip' }, on: false }],
  };
};
