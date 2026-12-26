// Warbeast: Splice. The deck: 72 animals, 36 weak (purple, numbers 1 to 3) and 36 strong (green, numbers 7 to 9).
// Row: id, name, size, head, body, limbs, then body traits (h/b/l, used only to rank). Attack and health are worked out from the row below; the terms and flavor text of each half are in HALF.
(function(G){
const KIN={
  M:{n:'Mammal',pl:'Mammals',sub:'Mammalia: hair and milk'},
  R:{n:'Reptile or bird',pl:'Reptiles and birds',sub:'Sauropsida: birds are living dinosaurs'},
  F:{n:'Fish or amphibian',pl:'Fish and amphibians',sub:'Vertebrates that start life in water'},
  A:{n:'Arthropod',pl:'Arthropods',sub:'Arthropoda: jointed legs, outer skeleton'},
  S:{n:'Soft-body',pl:'Soft-bodies',sub:'Molluscs, worms, jellyfish and starfish: no bones'}};
// The glossary. Every half of a card has one term, most with a number (N). v: how much a computer player likes one point of it. num: false for terms without a number.
const KW={
  spines:{n:'Spines',v:.8,num:true,t:'deals N extra damage to whatever attacks it'},
  armor:{n:'Armor',v:1.2,num:true,t:'takes N less damage from every hit'},
  bite:{n:'Bite',v:.7,num:true,t:'deals N extra damage when it attacks'},
  venom:{n:'Venom',v:.8,num:true,t:'whatever it fights loses N health at the start of its next turn'},
  dodge:{n:'Dodge',v:.7,num:true,t:'takes N less damage back when it attacks'},
  regrow:{n:'Regrow',v:1.2,num:true,t:'heals N at the start of your turn'},
  guard:{n:'Guard',v:1.5,t:'rivals must attack it before your other creatures'},
  camo:{n:'Camouflage',v:2,t:"can't be attacked until your next turn after you play or merge it"}};
// id | top term | top flavor | bottom term | bottom flavor. Alone, an animal uses both terms. A hybrid has the top of one card and the bottom of the other.
const HALF=`lion|bite 5|One roar carries eight kilometres.|guard|It stands between you and the pride.
wolf|bite 4|It noticed you an hour ago.|dodge 4|It can trot all night.
elephant|spines 4|The tusks never stop growing.|guard|Nothing walks past those legs.
gorilla|guard|He stares first. That is the warning.|armor 3|Ten men could not hold him.
hippo|bite 7|The jaws open wider than a door.|armor 4|Skin as thick as your thumb.
giraffe|dodge 5|It saw you coming from very far off.|spines 6|One kick can kill a lion.
goat|bite 4|It has never backed down from anything.|dodge 5|It stands where nothing can stand.
rabbit|camo|Two ears up, one eye always open.|dodge 3|Gone before you finish looking.
porcupine|spines 3|Thirty thousand reasons to back off.|regrow 1|It is in no hurry at all.
armadillo|armor 3|It wears its own front door.|camo|Four feet that dig faster than you do.
bat|dodge 3|It hears the shape of you.|camo|It sleeps by its toes, in the dark.
orca|bite 6|It plans the hunt with its mother.|dodge 4|Six tonnes, and hardly a ripple.
platypus|bite 2|The bill feels your heartbeat.|venom 4|There is a spur on that ankle.
glyptodon|armor 5|A boulder that eats grass.|guard|It simply does not move.
horse|dodge 4|It can see almost all the way round.|bite 5|Half a tonne at a full gallop.
molerat|regrow 1|It barely notices pain.|camo|Miles of tunnel, no light needed.
croc|bite 7|The mouth shuts, and stays shut.|camo|A log with a plan.
tortoise|armor 3|Older than your grandparents.|guard|Slow is not the same as weak.
cobra|venom 5|The hood opens. Stop walking.|camo|You did not hear it, did you?
chameleon|camo|One eye on you, one on lunch.|dodge 2|It lets go of nothing by accident.
triceratops|spines 5|Three horns, one bad temper.|guard|The herd stands in a ring.
stegosaurus|armor 3|Plates like a row of shields.|spines 6|The spikes are at the other end.
velociraptor|dodge 4|Feathers, teeth and ideas.|bite 5|It keeps one claw off the ground to stay sharp.
brachiosaurus|regrow 4|It eats the top of the forest.|guard|The ground shakes, then it arrives.
ankylosaurus|armor 5|Even its eyelids are armoured.|spines 4|The tail is a club.
pteranodon|dodge 5|Seven metres of wing, almost no weight.|bite 3|It snatches fish without landing.
archaeopteryx|bite 2|A beak full of teeth.|dodge 3|Half a bird is enough.
eagle|bite 5|It reads the ground from a mile up.|dodge 4|The talons lock shut on their own.
owl|camo|It turned its head. Only its head.|bite 3|You will not hear the wings.
penguin|regrow 1|It has not eaten for two months.|guard|Something small is asleep on its feet.
ostrich|dodge 4|The eye is bigger than the brain.|bite 5|Two toes, and it kicks forwards.
argentavis|dodge 5|A shadow the size of a plane.|bite 4|It walks up to the kill and takes it.
shark|bite 7|It smells one drop. It is on its way.|dodge 4|It has never once stopped swimming.
piranha|bite 3|Teeth that fit together like scissors.|dodge 2|There were more of them a second ago.
anglerfish|camo|Follow the pretty light.|bite 3|It swallows things bigger than itself.
seahorse|camo|Just a bit of weed, surely.|spines 1|Bones on the outside.
barreleye|dodge 2|It looks up through its own forehead.|camo|Very still, and very deep.
gulper|bite 3|Mostly mouth.|camo|The tail glows. The rest does not.
blindfish|dodge 3|It feels you move the water.|regrow 1|A thousand years without a sunrise.
dunkleosteus|armor 4|Its face is a suit of armour.|bite 6|It bit through other suits of armour.
hagfish|regrow 1|It ties itself in knots to get free.|armor 2|Now everything is slime.
frog|bite 2|The tongue is faster than a blink.|dodge 3|All leg, no warning.
axolotl|regrow 2|It can grow back part of its brain.|regrow 1|Lost a leg? Give it a month.
olm|camo|No eyes. No need.|regrow 1|It once went ten years without a meal.
eryops|bite 5|A mouth first, an animal second.|armor 3|It dragged itself out of the swamp.
diplocaulus|dodge 2|The head works like a wing.|regrow 2|Settled in the mud, and happy there.
scorpion|venom 7|The tail is the quick part.|armor 3|It can live through being frozen.
mantis|bite 5|It turns to look at you.|camo|A leaf, until it isn't.
crab|spines 2|The claw does the talking.|armor 3|Sideways, and very hard to stop.
tarantula|spines 4|It flicks hairs that burn.|venom 5|Eight feet, no footsteps.
cockroach|regrow 2|It can live a week without this bit.|dodge 3|Fifty body lengths a second.
beetle|bite 5|It lifts a hundred times its weight.|armor 4|Drop it. It lands fine.
honeybee|dodge 2|It dances out the way to the flowers.|venom 5|One sting, and it means it.
mantisshrimp|bite 7|The punch boils the water.|armor 3|It sees colours you have no name for.
butterfly|venom 3|It tastes exactly as bad as it looks.|dodge 2|It tastes with its feet.
meganeura|bite 4|A dragonfly with the wings of a crow.|dodge 5|Four wings, all of them steering.
trilobite|armor 2|Eyes made of crystal.|guard|Roll up and wait. It worked for ages.
whipspider|camo|It feels the dark with its front legs.|dodge 5|Flat enough to slip under bark.
yeticrab|regrow 4|It farms its dinner on its arms.|armor 3|It lives beside boiling water.
firefly|camo|Now you see it.|venom 3|It tastes terrible, and it tells you so.
octopus|camo|It was a rock a moment ago.|regrow 5|Every arm has a mind of its own.
squid|dodge 5|An eye the size of a dinner plate.|bite 6|The arms arrive before the squid does.
jellyfish|regrow 2|No heart, no brain, no worries.|venom 5|Do not touch the strings.
snail|armor 2|It carries the house along.|regrow 1|It could cross a razor blade unhurt.
starfish|spines 1|The skin is all little thorns.|regrow 2|One arm can become a whole new star.
earthworm|regrow 1|It eats the ground and leaves gardens.|camo|Five hearts, all underground.
anemone|venom 5|A flower that eats fish.|guard|It picked a rock. It stays.
ammonite|armor 4|A new room for every year.|dodge 4|It leaves backwards, in a hurry.
scalysnail|armor 3|The shell is plated with iron.|spines 2|So is the foot.
vampiresquid|camo|It pulls its own cloak over its head.|spines 4|The cloak is lined with spikes.
dumbo|dodge 4|It flies, more or less, with its ears.|regrow 4|It swallows its dinner whole.
tubeworm|regrow 2|No mouth. It lives on chemistry.|armor 2|The tube grows with it.`;
const T=`M
lion|Lion|M|5|3|4|rend||
wolf|Gray wolf|M|4|2|4|scent||
elephant|Elephant|L|5|6|2|||
gorilla|Mountain gorilla|L|3|5|5|||
hippo|Hippopotamus|L|5|6|1|rend||
giraffe|Giraffe|L|2|4|5|||
goat|Goat|M|4|2|3|||
rabbit|Rabbit|S|1|1|4|||swift
porcupine|Porcupine|S|1|3|1||spines|
armadillo|Armadillo|S|1|4|2||shell|
bat|Brown bat|S|2|1|3|scent||flight
orca|Orca|L|6|5|4|scent||
platypus|Platypus|S|3|2|3|venom||
glyptodon|Glyptodon|L|2|6|2||shell|
horse|Horse|L|2|4|6|||swift
molerat|Naked mole-rat|S|2|2|1|scent||
R
croc|Nile crocodile|L|6|5|2|rend||
tortoise|Galápagos tortoise|M|1|5|1||shell|
cobra|Indian cobra|S|4|2|3|venom||
chameleon|Veiled chameleon|S|2|2|3|||shed
triceratops|Triceratops|L|5|5|3|||
stegosaurus|Stegosaurus|L|1|5|4||spines|
velociraptor|Velociraptor|M|4|2|5|||swift
brachiosaurus|Brachiosaurus|L|1|6|4|||
ankylosaurus|Ankylosaurus|L|2|5|5||shell|
pteranodon|Pteranodon|S|3|1|5|||flight
archaeopteryx|Archaeopteryx|S|2|1|4|||flight
eagle|Bald eagle|S|4|2|4|rend||flight
owl|Horned owl|S|3|2|3|scent||flight
penguin|Emperor penguin|M|1|3|2|||
ostrich|Ostrich|L|2|3|6|||swift
argentavis|Argentavis|L|4|3|4|||flight
F
shark|Great white shark|L|6|5|3|rend||
piranha|Red-bellied piranha|S|4|1|2|rend||
anglerfish|Black seadevil|M|4|3|1|||
seahorse|Common seahorse|S|1|2|1||spines|
barreleye|Barreleye|S|3|2|2|scent||
gulper|Gulper eel|L|5|1|2|||
blindfish|Blind cave fish|S|2|2|3|scent||
dunkleosteus|Dunkleosteus|L|6|5|2||shell|
hagfish|Hagfish|S|1|2|3|||shed
frog|Bullfrog|S|2|2|4|||swift
axolotl|Axolotl|S|1|3|2||regrow|shed
olm|Olm|S|2|2|2||regrow|
eryops|Eryops|M|4|4|2|||
diplocaulus|Diplocaulus|M|3|3|3||regrow|
A
scorpion|Deathstalker scorpion|S|3|3|4|venom||
mantis|Praying mantis|S|4|1|4|rend||
crab|Edible crab|M|3|4|2||shell|shed
tarantula|Redknee tarantula|S|4|2|3|venom||shed
cockroach|American cockroach|S|1|3|4|||swift
beetle|Hercules beetle|M|5|4|1||shell|
honeybee|Honeybee|S|1|1|3|venom||flight
mantisshrimp|Mantis shrimp|M|6|2|2|||
butterfly|Monarch butterfly|S|1|1|2|||flight
meganeura|Meganeura|M|3|2|5|||flight
trilobite|Trilobite|M|1|4|3||shell|
whipspider|Whip spider|M|3|2|5|scent||
yeticrab|Yeti crab|M|2|3|4|||shed
firefly|Firefly|S|1|2|2|||flight
S
octopus|Octopus|M|4|2|5|||shed
squid|Giant squid|L|4|4|5|||
jellyfish|Moon jellyfish|M|3|2|1|venom||
snail|Garden snail|S|1|3|1||shell|
starfish|Common starfish|M|1|4|3||regrow|
earthworm|Common earthworm|S|1|2|2||regrow|
anemone|Beadlet anemone|M|3|3|1|venom||
ammonite|Ammonite|M|3|5|2||shell|
scalysnail|Scaly-foot snail|M|1|5|2||spines|
vampiresquid|Vampire squid|M|3|2|4|||shed
dumbo|Dumbo octopus|M|2|3|4|||swift
tubeworm|Giant tube worm|L|2|4|1||regrow|`;
const CARDS={};let kin='';
for(const r of T.split('\n')){if(r.length===1){kin=r;continue}
  const[id,n,size,h,b,l,kh,kb,kl]=r.split('|');
  CARDS[id]={id,n,kin,size,head:+h,body:+b,limbs:+l,tr:[kh,kb,kl]}}
// The weaker half of the animals are the purple cards, the rest green. Inside each half, head and limbs rank the attack and the body ranks the health.
{const V=c=>c.head+c.body+c.limbs+Math.max(c.head,c.body,c.limbs)*.6,by=f=>(a,b)=>f(a)-f(b)||(a.id<b.id?-1:1);
 const all=Object.values(CARDS).sort(by(V));
 [all.slice(0,36),all.slice(36)].forEach((L,g)=>{const lo=g?7:1;
  L.sort(by(c=>c.head*1.2+c.limbs)).forEach((c,i)=>{c.weak=!g;c.atk=lo+Math.floor(i/12)});
  L.sort(by(c=>c.body+V(c)/50)).forEach((c,i)=>{c.hp=lo+Math.floor(i/12)});})}
for(const r of HALF.split('\n')){const[id,a,at,b,bt]=r.split('|'),h=(x,f)=>{const[k,n]=x.split(' ');if(!KW[k]||!!KW[k].num!==!!+n)throw Error(r);return{k,n:+n||0,f}};CARDS[id].top=h(a,at);CARDS[id].low=h(b,bt)}
for(const c of Object.values(CARDS))if(!c.top)throw Error('no halves: '+c.id);
G.WBD={KIN,KW,CARDS};
})(globalThis);
