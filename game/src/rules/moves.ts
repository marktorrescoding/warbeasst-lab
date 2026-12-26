import type { Stat } from './species.ts';

export const PARTS = ['head', 'body', 'legs', 'tail'] as const;
export type Part = (typeof PARTS)[number];
// Where a mutation can grow: each part once, plus the senses and the reflexes.
export const SLOTS = [...PARTS, 'senses', 'reflexes'] as const;
type Slot = (typeof SLOTS)[number];
export const MOVES = ['bite', 'leg', 'body', 'call', 'special', 'guard'] as const;
export type MoveId = (typeof MOVES)[number];
export const STATUSES = ['bleed', 'poison', 'stun', 'blind', 'fear', 'rage'] as const;
export type Status = (typeof STATUSES)[number];
export type Stance = 'open' | 'covered' | 'rolled' | 'hidden'; // rolled up it guards, but earns nothing by it

type Shift = Readonly<Partial<Record<Stat, number>>>;

// Every action in the game is one of these: a bite, a howl, a guard and a special differ only in numbers.
export type Move = {
  readonly name: string;
  readonly power: number; // 0 never strikes; 1 is shown as a power of 100
  readonly part: Part; // the part that does it; break that part and the move fails
  readonly haste?: number; // 2 guards, 1 goes first, -1 goes last
  readonly stance?: Stance;
  readonly sure?: number; // cannot be dodged
  readonly breach?: number; // ignores guard
  readonly raw?: number; // ignores defense
  readonly maim?: number; // extra damage to the part
  readonly splash?: Part; // also hurts this part
  readonly opening?: number; // extra on a hurt part
  readonly healthy?: number; // extra while healthy
  readonly finish?: number; // extra on a weak enemy
  readonly easy?: number; // extra on an enemy below half health
  readonly drain?: number; // enemy charge lost
  readonly feeds?: number; // share of its damage it heals
  readonly wide?: number; // cannot be aimed: it always hits the body
  readonly far?: number; // it never touches the enemy
  readonly once?: number; // works once per fight
  readonly swift?: number; // its status takes hold only when it goes first
  readonly sap?: Shift; // changes the enemy's stats
  readonly lift?: Shift; // changes your own
  readonly inflict?: Status;
  readonly self?: Status;
  readonly ripe?: number; // charge its status needs, if not the usual
  readonly peak?: Partial<Omit<Move, 'name' | 'part' | 'peak'>>; // what is different at full charge only
};

type Perk = 'patient' | 'shed' | 'baffling' | 'quills' | 'good boy' | 'nine lives' | 'bolt' | 'feast' | 'lick' | 'thorns' | 'ambush' | 'glands' | 'hump' | 'snack' | 'sore' | 'outrun' | 'batter' | 'underdog' | 'elusive' | 'zigzag' | 'possum' | 'unseen' | 'sees through' | 'true aim' | 'quick study' | 'stinks' | 'blur' | 'undying' | 'phantom' | 'zen' | 'tireless' | 'ghost saber' | 'bone eater' | 'blood focus' | 'reaper' | 'evergreen' | 'unstoppable' | 'devil horns' | 'big ego' | 'headbanger' | 'high horse' | 'loudmouth' | 'nine tails' | 'hogzilla' | 'finds' | 'trail' | 'lucky' | 'rude awakening' | 'stampede' | `slip ${MoveId}` | `no ${Status}` | `firm ${Part}`;
export type Perks = Readonly<Partial<Record<Perk, number>>>;

export type Special =
  | { readonly kind: 'move'; readonly text: string; readonly move: Move }
  | { readonly kind: 'trait'; readonly name: string; readonly text: string; readonly perks: Perks };

// Every knob at rest, so the fight never asks whether one is missing.
const PLAIN = {
  haste: 0, stance: 'open', sure: 0, breach: 0, raw: 0, maim: 0, opening: 0, healthy: 0, finish: 0, easy: 0, drain: 0, feeds: 0, wide: 0, far: 0, once: 0, swift: 0, sap: {}, lift: {},
} satisfies Omit<Move, 'name' | 'power' | 'part'>;
export type FullMove = Move & Required<Pick<Move, keyof typeof PLAIN>>;
export const complete = (move: Move): FullMove => ({ ...PLAIN, ...move });

export const CALLS = {
  howl: { name: 'howl', power: 0, part: 'head', lift: { attack: 2 } },
  growl: { name: 'growl', power: 0, part: 'head', sap: { attack: -2 } },
  glare: { name: 'glare', power: 0, part: 'head', sap: { dodge: -2, speed: -2 } },
  roar: { name: 'roar', power: 0, part: 'head', sap: { defense: -2 } },
} satisfies Record<string, Move>;

export const GUARD: Move = { name: 'guard', power: 0, part: 'body', haste: 2, stance: 'covered' };

// What each basic attack is good at, before its name for the level is added.
export const BASICS = {
  bite: { power: 1, part: 'head' },
  claw: { power: 0.9, part: 'legs', raw: 0.4 },
  kick: { power: 0.95, part: 'legs', maim: 0.5 },
  punch: { power: 0.95, part: 'legs', finish: 0.4 },
  body: { power: 0.8, part: 'body', drain: 1 },
} satisfies Record<string, Omit<Move, 'name'>>;

// How an animal gives away its next move.
export const TELLS: Readonly<Record<MoveId, string>> = {
  bite: 'head low, jaws parted',
  leg: 'one foot lifted',
  body: 'crouched, head tucked',
  call: 'head thrown back',
  special: 'reared, tail up',
  guard: 'leaning away',
};

// A seventh name is for a dogwolf, the only one that gets that far.
export const LADDERS = {
  bite: ['nip', 'bite', 'snap', 'clamp', 'crunch', 'gnash', 'big bad bite'],
  claw: ['scratch', 'swipe', 'slash', 'gash', 'rend', 'shred', 'ribbons'],
  kick: ['kick', 'buck', 'stamp', 'rib breaker', 'jawbreaker', 'lights out'],
  punch: ['jab', 'punch', 'hook', 'uppercut', 'haymaker', 'knockout'],
  body: ['shove', 'bump', 'tackle', 'slam', 'wallop', 'bulldoze', 'wrecking ball'],
} satisfies Record<keyof typeof BASICS, readonly string[]>;

type Mutation = {
  readonly name: string;
  readonly text: string;
  readonly part: Slot;
  readonly perks?: Perks;
  readonly stats?: Shift;
  readonly inflict?: Readonly<Partial<Record<MoveId, Status>>>;
  readonly ripe?: number; // charge its status needs, when that is not the usual
};
const MUTATIONS = {
  venom: { name: 'venom fangs', text: 'bite poisons', part: 'head', inflict: { bite: 'poison' } },
  saw: { name: 'saw teeth', text: 'bite bleeds', part: 'head', inflict: { bite: 'bleed' }, ripe: 4 },
  dread: { name: 'dread throat', text: 'call scares: charge drains', part: 'head', inflict: { call: 'fear' }, ripe: 4 },
  spines: { name: 'spines', text: 'whoever hits its body gets hurt', part: 'body', perks: { thorns: 1 } },
  plates: { name: 'plates', text: '+2 defense, -0.5 speed', part: 'body', stats: { defense: 2, speed: -0.5 } },
  glow: { name: 'lantern skin', text: 'call blinds, +0.5 dodge', part: 'body', inflict: { call: 'blind' }, ripe: 4, stats: { dodge: 0.5 } },
  shock: { name: 'shock pads', text: 'leg attack stuns, -0.5 speed', part: 'legs', inflict: { leg: 'stun' }, stats: { speed: -0.5 } },
  tendons: { name: 'spring tendons', text: '+2 speed, +0.5 dodge', part: 'legs', stats: { speed: 2, dodge: 0.5 } },
  adrenal: { name: 'adrenal glands', text: 'flies into a rage at half health, once a fight', part: 'legs', perks: { glands: 1 } },
  stinger: { name: 'stinger', text: 'a fully charged body attack poisons', part: 'tail', inflict: { body: 'poison' }, ripe: 6 },
  club: { name: 'club tail', text: 'body attack stuns, -0.5 speed', part: 'tail', inflict: { body: 'stun' }, stats: { speed: -0.5 } },
  whip: { name: 'whip tail', text: '+2 dodge, -0.5 speed', part: 'tail', stats: { dodge: 2, speed: -0.5 } },
  third: { name: 'third eye', text: 'sees through boss feints, +1 senses, +6% critical', part: 'senses', perks: { 'sees through': 1, lucky: 1 }, stats: { senses: 1 } },
  echo: { name: 'echolocation', text: "+1.5 senses, can't be blinded or dazzled", part: 'senses', perks: { 'no blind': 1, finds: 1 }, stats: { senses: 1.5 } },
  hound: { name: 'bloodhound', text: '+2 senses, the bleeding cannot dodge', part: 'senses', perks: { trail: 1 }, stats: { senses: 2 } },
  skin: { name: 'loose skin', text: 'bites often miss it, +0.5 dodge', part: 'reflexes', perks: { 'slip bite': 1 }, stats: { dodge: 0.5 } },
  trigger: { name: 'hair trigger', text: 'leg attacks often miss it, +0.5 dodge', part: 'reflexes', perks: { 'slip leg': 1 }, stats: { dodge: 0.5 } },
  ragdoll: { name: 'ragdoll', text: 'body attacks often miss it, +0.5 dodge', part: 'reflexes', perks: { 'slip body': 1 }, stats: { dodge: 0.5 } },
} satisfies Record<string, Mutation>;
export type MutationId = keyof typeof MUTATIONS;
export const mutation = (id: MutationId): Mutation => MUTATIONS[id];
export const MUTATION_IDS: readonly MutationId[] = ['venom', 'saw', 'dread', 'spines', 'plates', 'glow', 'shock', 'tendons', 'adrenal', 'stinger', 'club', 'whip', 'third', 'echo', 'hound', 'skin', 'trigger', 'ragdoll'];
