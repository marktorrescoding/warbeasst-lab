// Every number worth tuning, in one place.
// How enemies choose, step by step. `sharp`: how surely it takes what looks best; `sense`: no guard that stops nothing and no call that changes nothing; `patience`: how much it prefers charged blows;
// `wary` and `timing`: how it likes to guard, by its own charge and by what is coming; `finish`: extra for a blow that kills; `ripe`: how much it minds a blow too early for its status; `reads`: how much it minds a guard that would stop it; `feint`: how often it shows a false stance; `dreams`: how often it imagines each idea, `depth`: how many turns beyond this one, `stock`: what a point of charge is worth to it at the end of that, and `gut`: how much its first thought still counts.
const LEVEL = { sharp: 2, sense: true, patience: 0, wary: 0.017, timing: 0, finish: 0, ripe: 0, reads: 0, aims: 'anywhere', feint: 0, dreams: 0, depth: 0, gut: 0, stock: 0 } as const;
type Aims = 'anywhere' | 'where it helps' | 'to cripple';
type Step = { readonly [key in keyof typeof LEVEL]: (typeof LEVEL)[key] extends number ? number : (typeof LEVEL)[key] extends boolean ? boolean : Aims };
const WITS: readonly [Step, Step, ...Step[]] = [
  { ...LEVEL, sharp: 0, sense: false },
  { ...LEVEL, sharp: 0, sense: false },
  { ...LEVEL, patience: 0.5 },
  { ...LEVEL, sharp: 3, patience: 0.5, ripe: 0.5, finish: 1, aims: 'where it helps' },
  { ...LEVEL, sharp: 3, patience: 0.5, ripe: 0.5, finish: 2, timing: 0.6, aims: 'to cripple', feint: 0.25 },
  { ...LEVEL, sharp: 3, patience: 0.5, ripe: 0.5, finish: 2, timing: 0.6, aims: 'to cripple', feint: 0.25, dreams: 4, depth: 1, gut: 1 },
  { ...LEVEL, sharp: 3, patience: 0.5, ripe: 0.5, finish: 2, timing: 0.6, aims: 'to cripple', feint: 0.3, dreams: 10, depth: 2, gut: 0.5, stock: 0.02 },
];

export const RULES = {
  hit: 0.2, // share of health an even hit takes
  spread: { least: 0.85, most: 1 }, // a blow that lands does this much of the most it can, by luck; `hit` is what it does on average
  base: 6, // added to every stat, so one point matters less the higher this is
  chargeBase: 0.5, // damage at no charge
  chargeStep: 0.15, // and for each point of it
  full: 6, // as charged as a move gets: it is also harder to dodge, see fullAim
  start: 3, // charge at the start of a fight
  apart: 1, // one of the three basic attacks starts with this much more, another with this much less
  specialCharge: 3, // charge a special needs before it can be used
  ripe: { bleed: 5, poison: 5, stun: 6, blind: 5, fear: 5, rage: 3 }, // charge needed before a status takes hold
  level: 0.1, // damage gained per move level
  kills: [1, 3, 6, 10, 15], // kills with a move to reach level 2, 3, 4, 5, 6
  seventh: 21, // and level 7, for a dogwolf only
  aimed: 0.6, // damage to health when not hitting the body
  part: 2, // how fast a part breaks compared with health
  broken: 0.5, // strength left in a broken part, and in a move made with it; a part that is only hurt loses nothing
  through: 0.5, // share of a stronger blow that breaks through it
  fortress: 2, // charge a fortress guard loses by guarding; any other move, or guard, falls to 1
  counter: 1, // charge every move gains from blocking a real hit
  tired: 0.5, // chance to stay hidden kept each time it is repeated
  focus: 3, // for a whole area, boss included; the dog gets it back every fight
  focusCharge: 2, // a good boy adds one more
  praise: 0.02, // and health that each focus gives it back
  lastsFor: { bleed: 3, poison: 1, stun: 1, blind: 2, fear: 3, rage: 3 }, // turns; poison never wears off, and a stun waits for the turn it takes
  bleed: 0.03, // health lost at the end of each turn
  poison: 0.015, // the same, but for the whole fight
  rage: 1.35,
  thorns: 0.04,
  aim: { bite: 0.8, leg: 0.85, body: 0.9, special: 0.8, call: 1, guard: 1 }, // hit chance when senses equal dodge: the heavier the blow, the less sure
  aimStep: 0.1, // hit chance for each point of senses over dodge
  fullAim: 0.2, // hit chance a full charge adds; all the way to certain
  leastHit: 0.3, // no blow is less sure than this, however well the enemy dodges; only blindness goes below it
  luck: 0.02, // everyone's chance of a critical hit
  keen: 0.02, // and more for each point of senses
  luckMost: 0.35, // the most that senses and luck can make of it: above this it would be chance, not skill
  insight: 0.06, // more of it for a third eye
  critical: 2, // force of a critical hit
  cap: 19, // points an ordinary cross can hold in all, before mutations and meals; what is over comes off its highest stat, one point at a time
  bolt: 0.2, // extra damage from a horse that goes first
  lives: 9, // a pure cat's lives, for the whole run: all but the last send it home with full health
  quills: 0.1, // health an attacker loses on a guard with quills
  snack: 0.1, // health an anteater gets back after every fight
  hump: 0.1, // health a camel gets back when it falls below half, once a fight
  tough: { player: 1, prey: 0.5, boss: 0.8 }, // how much punishment each can take
  rare: 0.5, // one special cross waits among the animals of the first or second area of round two; the chance of another in the third or fourth
  mutants: [1, 1, 2, 2, 3, 3], // mutations carried in each area of round two, boss included; the very last boss has one more
  crossed: { points: 19, partners: 3, least: 5 }, // a round-two boss has at least as many points as an extinct animal, and the best crosses of an area are taken until there are this many `partners` and at `least` this many crosses. `cap` keeps it from being overpowered
  fitting: { most: 5, slips: 4, denies: 4, long: 8 }, // how far a boss's mutations may go: no speed or dodge past `most`; no reflexes past dodge `slips`, no stun, blindness or fear past dodge `denies`; poison from this much health and defense on
  fierce: { player: 1, prey: 0.7, boss: 0.85, mutant: 0.9, last: 1 }, // how hard each hits; bosses more with every round
  patience: 0.2, // extra damage for every turn a patient hunter waited
  patient: 3, // turns of waiting that count
  shift: 3, // furthest a howl or growl can move a stat
  ambush: 0.5,
  sore: { step: 0.08, below: [0.75, 0.5, 0.25] }, // a sore loser hits this much harder for each of these its health is below
  outrun: { step: 0.15, most: 0.45 }, // hit chance lost for each point of speed a cheetah has over its enemy
  elusive: 0.15, // hit chance lost against an animal that darts about
  underdog: 0.2, // extra damage to an enemy born with, or grown to, more health
  slip: 0.5, // share of the chance to hit lost against someone who slips that kind of blow
  trust: 3, // guards in a row before a calm animal leaves you alone
  zen: 0.05, // healed by blocking a real hit
  boneMeal: 0.1, // healed by breaking a part
  blood: 0.1, // health a minotaur pays to fill a move's charge
  regrow: 0.5, // how far an evergreen's hurt parts grow back; for a juggernaut, how well a broken part still works
  sap: 0.03, // health an evergreen grows back every third turn
  stilts: 0.4, // extra damage of its kicks, from so high up
  hog: 0.1, // health from one feast and attack from the next, in turn; a whole run has room for 47
  herd: 0.12, // extra damage for each attack in a row before this one
  ring: 0.75, // damage of a headbanger's stunning blow
  rude: 1.2, // damage of a rude awakening's first blow, which cannot miss
  ego: 0.3, // extra damage while its health is above the next number
  humbled: 0.3,
  horned: 1, // turns the enemy of a devil starts scared
  reaper: 0.15, // extra at full charge, which also cannot miss
  deep: 1, // extra bleeding from a ghost saber's bites
  zigzag: 1, // charge gained by a dodge
  playDead: 0.25, // health an opossum gets home with
  lick: 0.35,
  stalk: 2,
  feast: 3,
  body: 3, // DNA for beating the killer at your last body
  bossDna: 3, // as much as the first two heals after it cost, which is all your health
  heal: { cost: 1, more: 1, amount: 0.5 }, // more: what each heal adds to the price of the next, until you beat a boss; of its health, and of every part that is hurt but not broken
  mend: { cost: 2 }, // makes one broken part whole
  rally: { cost: 10 }, // brings a last stand back, once in a run and only after the areas have mutated
  mutate: [6, 12, 19, 27, 36, 45], // most runs end with two to four; all six takes feasting after most fights
  skill: { wild: 2, boss: 4, mutated: 3, rare: 5, mutant: 5, last: 6 }, // how clever each kind of enemy is: a step in `wits`
  wits: WITS,
  bait: 0.5, // how often a boss with a full blow ready first shows its signature move to draw out a guard that would stop it
} as const;
