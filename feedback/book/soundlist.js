// Every sound in the game: file, name, who or when. Kept apart from the recordings so that the lists can count them without loading them.
export const SOUNDS = [
  ['Animal voices', [
    ['bark', 'Bark', 'Dog'], ['howl', 'Howl', 'Wolf'], ['yip', 'Yip', 'Arctic fox'], ['laugh', 'Laugh', 'Hyena'], ['screech', 'Screech', 'Spider monkey'], ['badger', 'Badger', 'Wolverine, honey badger'],
    ['yowl', 'Yowl', 'Cat, lynx'], ['hiss', 'Hiss', 'Opossum, skunk, porcupine'], ['snort', 'Snort', 'Armadillo, anteater, hare, capybara, sable antelope, giraffe, rhino'], ['grunt', 'Grunt', 'Wombat, boar, hell pig'],
    ['snarl', 'Snarl', 'Cougar, cheetah, snow leopard'], ['lion', 'Roar', 'Lion, tiger, sabertooth'], ['bear', 'Bear', 'Grizzly, polar bear, giant sloth'], ['bellow', 'Bellow', 'Bull, moose'], ['bison', 'Bison', 'Bison, buffalo, musk ox'],
    ['camel', 'Camel', 'Camel'], ['squeal', 'Squeal', 'Pig'], ['hippo', 'Hippo', 'Hippo'], ['neigh', 'Neigh', 'Horse'], ['zebra', 'Zebra', 'Zebra'], ['bleat', 'Bleat', 'Goat, bighorn'], ['bugle', 'Bugle', 'Irish elk'],
    ['trumpet', 'Trumpet', 'Elephant, mammoth'], ['ape', 'Ape', 'Gorilla, giant ape'],
  ]],
  ['Moves', [
    ['bite', 'Bite', ''], ['chomp', 'Chomp', 'Heavy bites and crushing'], ['nip', 'Nip', ''], ['claw', 'Claw', 'Swipes'], ['maul', 'Maul', 'Mauling and grabbing'], ['kick', 'Kick', ''], ['stomp', 'Stomp', ''], ['punch', 'Punch', ''],
    ['slam', 'Slam', 'Body slams and trampling'], ['butt', 'Butt', 'Head butts and rams'], ['gore', 'Gore', 'Horns, tusks and charges'], ['pounce', 'Pounce', ''], ['spray', 'Spray', 'The skunk'], ['vanish', 'Vanish', 'The lynx'],
    ['drum', 'Chest drumming', 'The gorilla'], ['guard', 'Guard', ''],
  ]],
  ['What came of it', [['hit', 'Hit', ''], ['block', 'Block', ''], ['dodge', 'Dodge', ''], ['miss', 'Miss', ''], ['crack', 'Crack', 'A part breaks']]],
  ['Hurt and death', [
    ['hurtcat', 'Hurt: cat', ''], ['hurtdog', 'Hurt: dog', ''], ['hurtgoat', 'Hurt: goat', ''], ['hurtpig', 'Hurt: pig', ''], ['hurthorse', 'Hurt: horse', ''], ['hurtbig', 'Hurt: big animal', ''],
    ['diecat', 'Death: cat', ''], ['diedog', 'Death: dog', ''], ['diegoat', 'Death: goat', ''], ['diepig', 'Death: pig', ''], ['diebig', 'Death: giant', ''],
  ]],
  ['Statuses, eating and the lab', [
    ['stun', 'Stun', ''], ['bleed', 'Bleed', ''], ['poison', 'Poison', ''], ['blind', 'Blind', ''], ['fear', 'Fear', ''], ['rage', 'Rage', ''], ['thorns', 'Thorns', 'Spines hurting the attacker'], ['heart', 'Heart', ''],
    ['lick', 'Lick wounds', ''], ['chew', 'A feast bite', ''], ['burp', 'Burp', 'After a feast'], ['mutate', 'Buying a mutation', 'You marked the old one not good on 22 December'],
  ]],
  ['Levelling, winning and dying', [
    ['tick', 'Tick', 'A kill counted on a move'], ['rise', 'Rise', 'A move goes up a level'], ['fanfare', 'Fanfare', 'Your animal goes up a level'], ['beat', 'One drum beat', 'You marked the old one not good on 22 December'],
    ['apex', 'Apex', ''], ['toll', 'Toll', 'Your animal dies'],
  ]],
];
export const SOUND_LIST = SOUNDS.flatMap(([, list]) => list);
export const SOUND_IDS = SOUND_LIST.map(([file]) => `sound-${file}`);
