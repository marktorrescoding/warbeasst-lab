import type { Perks } from './moves.ts';
import type { SpeciesId } from './species.ts';

// line: its health, attack, defense, speed, dodge and senses, whichever parts it got. Its own ability takes the place of its parents'.
// Some pairs make something no single animal is. It is born with the hybrid, whichever way the parts are split, and stays a secret until then.
// Some special crosses always stand on the same legs, whichever parent gave them, and strike with the front ones.
type Stance = { readonly front: SpeciesId; readonly hind: SpeciesId };
type Secret = { readonly name: string; readonly line: string; readonly ability: string; readonly text: string; readonly pair: readonly [SpeciesId, SpeciesId]; readonly perks: Perks; readonly legs?: Stance };
const SECRETS = {
  dogwolf: { name: 'dogwolf', line: '344434', ability: 'new tricks', text: 'kills count twice, and its moves reach level 7', pair: ['dog', 'wolf'], perks: { 'quick study': 1 } },
  stink: { name: 'stink bomb', line: '436234', ability: 'eye-watering', text: 'an attack that hits its body blinds the attacker', pair: ['skunk', 'porcupine'], perks: { stinks: 1 } },
  blur: { name: 'blur', line: '231664', ability: 'double time', text: 'acts twice on the turn after a dodge', pair: ['hare', 'cheetah'], perks: { blur: 1 } },
  undying: { name: 'undying', line: '344324', ability: 'not today', text: '2 last stands instead of 1', pair: ['opossum', 'wolverine'], perks: { undying: 1 } },
  phantom: { name: 'phantom stripes', line: '342463', ability: 'missed me', text: 'after a dodge, its next attack cannot miss and is critical', pair: ['zebra', 'tiger'], perks: { phantom: 1 } },
  zen: { name: 'zen', line: '534325', ability: 'happy place', text: 'guarding a real hit heals it by 5 health', pair: ['capybara', 'camel'], perks: { zen: 1 } },
  fortress: { name: 'fortress', line: '656003', ability: 'immovable object', text: 'after it guards, its guard loses only 2 charge instead of dropping to 1', pair: ['armadillo', 'mammoth'], perks: { tireless: 1 } },
  ghost: { name: 'ghost saber', line: '352444', ability: 'deep cuts', text: 'every bite bleeds, and the bleeding hurts twice as much', pair: ['snowleopard', 'smilodon'], perks: { 'ghost saber': 1 } },
  bone: { name: 'bone eater', line: '463313', ability: 'crunch time', text: 'heals 10 health when it breaks a part', pair: ['hyena', 'daeodon'], perks: { 'bone eater': 1 } },
  eyes: { name: 'dead eye', line: '342436', ability: 'bullseye', text: "attacks aimed at the enemy's head, legs or tail keep all damage", pair: ['lynx', 'cougar'], perks: { 'true aim': 1 } },
  minotaur: { name: 'minotaur', line: '554312', ability: 'seeing red', text: 'focus fills the charge and enrages it, but works on attacks only and costs 10% health', pair: ['bull', 'gigantopithecus'], perks: { 'blood focus': 1 } },
  reaper: { name: 'reaper', line: '454214', ability: 'knock knock', text: 'at full charge its attacks cannot miss, go through guards and do 15% more damage', pair: ['anteater', 'megatherium'], perks: { reaper: 1 } },
  evergreen: { name: 'evergreen', line: '543323', ability: 'back in bloom', text: 'every third turn, broken parts grow back halfway and it heals 3 health', pair: ['irishelk', 'moose'], perks: { evergreen: 1 } },
  juggernaut: { name: 'juggernaut', line: '545213', ability: 'walk it off', text: 'broken parts never stop it and weaken it half as much; nothing stuns it', pair: ['elephant', 'rhino'], perks: { unstoppable: 1, 'no stun': 1 } },
  devil: { name: 'devil horns', line: '343433', ability: 'jump scare', text: 'the enemy starts every fight scared for 1 turn', pair: ['goat', 'sable'], perks: { 'devil horns': 1 } },
  ego: { name: 'big ego', line: '342443', ability: 'showing off', text: '30% more damage while above 30% health', pair: ['cat', 'lion'], perks: { 'big ego': 1 } },
  headbanger: { name: 'headbanger', line: '535313', ability: 'return to sender', text: 'the first hit it guards each fight loads a blow that stuns', pair: ['bighorn', 'muskox'], perks: { headbanger: 1 } },
  highhorse: { name: 'high horse', line: '433424', ability: 'legs for days', text: 'too tall: kicks do 40% more damage, and its head cannot break until its legs do', pair: ['horse', 'giraffe'], perks: { 'high horse': 1 } },
  loudmouth: { name: 'loudmouth', line: '554213', ability: 'no indoor voice', text: 'its calls are twice as strong', pair: ['gorilla', 'hippo'], perks: { loudmouth: 1 }, legs: { front: 'gorilla', hind: 'hippo' } },
  ninetails: { name: 'nine tails', line: '342445', ability: 'yoink', text: 'a clean hit steals 1 charge from the most charged enemy move for its own least charged one', pair: ['arcticfox', 'spidermonkey'], perks: { 'nine tails': 1 } },
  unbreakable: { name: 'unbreakable', line: '436225', ability: 'built to last', text: 'nothing on it ever breaks', pair: ['honeybadger', 'wombat'], perks: { 'firm head': 1, 'firm legs': 1, 'firm tail': 1 } },
  hogzilla: { name: 'hogzilla', line: '543224', ability: 'growing boy', text: 'grows with every feast: +0.1 health, then +0.1 attack, in turn', pair: ['pig', 'polarbear'], perks: { hogzilla: 1 } },
  awakening: { name: 'rude awakening', line: '544313', ability: 'poked the bear', text: 'once a fight, at half health, every move fills up, and its next attack cannot miss and does 20% more damage', pair: ['grizzly', 'buffalo'], perks: { 'rude awakening': 1 } },
  stampede: { name: 'stampede', line: '444323', ability: 'another one', text: 'each attack in a row adds 12% damage to the next one', pair: ['bison', 'boar'], perks: { stampede: 1 } },
} satisfies Record<string, Secret>;
export type SecretId = keyof typeof SECRETS;
export const secret = (id: SecretId): Secret => SECRETS[id];
export const SECRET_IDS: readonly SecretId[] = ['dogwolf', 'stink', 'blur', 'undying', 'phantom', 'zen', 'fortress', 'ghost', 'bone', 'eyes', 'minotaur', 'reaper',
  'evergreen', 'juggernaut', 'devil', 'ego', 'headbanger', 'highhorse', 'loudmouth', 'ninetails', 'unbreakable', 'hogzilla', 'awakening', 'stampede'];

export const secretBetween = (a: SpeciesId, b: SpeciesId): SecretId | null =>
  SECRET_IDS.find((id) => a !== b && secret(id).pair.includes(a) && secret(id).pair.includes(b)) ?? null;

