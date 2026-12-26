// Warbeast: Splice. The deck: 72 animals, 36 weak (purple, numbers 1 to 4) and 36 strong (green, numbers 5 to 9).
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
  spines:{n:'Spines',v:.5,num:true,t:'deals N extra damage to whatever hunts it'},
  armor:{n:'Armor',v:.7,num:true,t:'takes N less damage when it is hunted'},
  bite:{n:'Bite',v:.7,num:true,t:'deals N extra damage when it hunts'},
  venom:{n:'Venom',v:.8,num:true,t:'whatever it fights loses N health at the start of its next turn'},
  dodge:{n:'Dodge',v:.7,num:true,t:'takes N less damage back when it hunts'},
  regrow:{n:'Regrow',v:1.2,num:true,t:'heals N at the start of your turn'},
  guard:{n:'Guard',v:1.5,t:'rivals must hunt it before your other creatures'},
  camo:{n:'Camouflage',v:2,t:"can't be hunted until your next turn after you play or merge it"},
  slow:{n:'Slow',v:-2.5,t:"can't hunt, forage or merge on your next turn after you play or merge it"}};
// Balance: big numbers get small terms and small numbers get good ones. Among weak animals, only those adding up to 5 or less can have Camouflage (time to merge);
// from 6 up they are Slow (rivals get an extra turn to kill them). Strong animals with low numbers have the best terms.
// Defending has the edge: Spines (up to 11) and Armor (up to 8) only work when hunted, while the hunter's terms, Bite and Dodge, never go over 3.
// id | top term | top flavor | bottom term | bottom flavor. Alone, an animal uses both terms. A hybrid has the top of one card and the bottom of the other.
const HALF=`lion|bite 1|One roar carries eight kilometres.|guard|It stands between you and the pride.
wolf|bite 2|It noticed you an hour ago.|dodge 3|It can trot all night.
elephant|spines 5|The tusks never stop growing.|guard|Nothing walks past those legs.
gorilla|guard|He stares first. That is the warning.|armor 4|Ten men could not hold him.
hippo|bite 2|The jaws open wider than a door.|armor 4|Skin as thick as your thumb.
giraffe|dodge 3|It saw you coming from very far off.|spines 9|One kick can kill a lion.
goat|bite 3|It has never backed down from anything.|dodge 3|It stands where nothing can stand.
rabbit|camo|Two ears up, one eye always open.|dodge 3|Gone before you finish looking.
porcupine|spines 9|Thirty thousand reasons to back off.|regrow 1|It is in no hurry at all.
armadillo|armor 4|It wears its own front door.|camo|Four feet that dig faster than you do.
bat|dodge 3|It hears the shape of you.|camo|It sleeps by its toes, in the dark.
orca|bite 1|It plans the hunt with its mother.|dodge 1|Six tonnes, and hardly a ripple.
platypus|slow|Out of the water, it waddles.|venom 2|There is a spur on that ankle.
glyptodon|armor 6|A boulder that eats grass.|guard|It simply does not move.
horse|dodge 3|It can see almost all the way round.|bite 2|Half a tonne at a full gallop.
molerat|regrow 2|It barely notices pain.|camo|Miles of tunnel, no light needed.
croc|bite 2|The mouth shuts, and stays shut.|armor 2|A back like old roof tiles.
tortoise|armor 4|Older than your grandparents.|guard|Slow is not the same as weak.
cobra|venom 3|The hood opens. Stop walking.|slow|Big meal last week. Still busy with it.
chameleon|camo|One eye on you, one on lunch.|dodge 2|It lets go of nothing by accident.
triceratops|spines 5|Three horns, one bad temper.|guard|The herd stands in a ring.
stegosaurus|armor 6|Plates like a row of shields.|spines 9|The spikes are at the other end.
velociraptor|dodge 2|Feathers, teeth and ideas.|bite 2|It keeps one claw off the ground to stay sharp.
brachiosaurus|regrow 3|It eats the top of the forest.|guard|The ground shakes, then it arrives.
ankylosaurus|armor 6|Even its eyelids are armoured.|spines 7|The tail is a club.
pteranodon|dodge 3|Seven metres of wing, almost no weight.|bite 3|It snatches fish without landing.
archaeopteryx|bite 1|A beak full of teeth.|dodge 2|Half a bird is enough.
eagle|bite 2|It reads the ground from a mile up.|dodge 3|The talons lock shut on their own.
owl|slow|It is noon. Come back later.|bite 1|You will not hear the wings.
penguin|regrow 1|It has not eaten for two months.|guard|Something small is asleep on its feet.
ostrich|dodge 3|The eye is bigger than the brain.|bite 2|Two toes, and it kicks forwards.
argentavis|dodge 2|A shadow the size of a plane.|bite 1|It walks up to the kill and takes it.
shark|bite 2|It smells one drop. It is on its way.|dodge 1|It has never once stopped swimming.
piranha|bite 2|Teeth that fit together like scissors.|dodge 1|There were more of them a second ago.
anglerfish|slow|It waits. That is the whole plan.|bite 1|It swallows things bigger than itself.
seahorse|camo|Just a bit of weed, surely.|spines 7|Bones on the outside.
barreleye|dodge 2|It looks up through its own forehead.|camo|Very still, and very deep.
gulper|bite 1|Mostly mouth.|camo|The tail glows. The rest does not.
blindfish|dodge 2|It feels you move the water.|regrow 1|A thousand years without a sunrise.
dunkleosteus|armor 2|Its face is a suit of armour.|bite 1|It bit through other suits of armour.
hagfish|regrow 2|It ties itself in knots to get free.|armor 4|Now everything is slime.
frog|bite 1|The tongue is faster than a blink.|slow|It sits there until lunch walks by.
axolotl|regrow 2|It can grow back part of its brain.|regrow 1|Lost a leg? Give it a month.
olm|camo|No eyes. No need.|regrow 2|It once went ten years without a meal.
eryops|bite 3|A mouth first, an animal second.|armor 8|It dragged itself out of the swamp.
diplocaulus|slow|You try turning with that head.|regrow 1|Settled in the mud, and happy there.
scorpion|venom 7|The tail is the quick part.|armor 6|It can live through being frozen.
mantis|bite 2|It turns to look at you.|camo|A leaf, until it isn't.
crab|spines 3|The claw does the talking.|slow|New shell. It is still going hard.
tarantula|spines 9|It flicks hairs that burn.|venom 6|Eight feet, no footsteps.
cockroach|regrow 1|It can live a week without this bit.|slow|Too cold to run tonight.
beetle|bite 3|It lifts a hundred times its weight.|armor 8|Drop it. It lands fine.
honeybee|dodge 3|It dances out the way to the flowers.|venom 5|One sting, and it means it.
mantisshrimp|bite 3|The punch boils the water.|armor 2|It sees colours you have no name for.
butterfly|venom 4|It tastes exactly as bad as it looks.|camo|Wings shut, it is a dead leaf.
meganeura|bite 3|A dragonfly with the wings of a crow.|dodge 3|Four wings, all of them steering.
trilobite|slow|It has somewhere to be, eventually.|guard|Roll up and wait. It worked for ages.
whipspider|camo|It feels the dark with its front legs.|dodge 3|Flat enough to slip under bark.
yeticrab|regrow 5|It farms its dinner on its arms.|armor 8|It lives beside boiling water.
firefly|camo|Now you see it.|venom 4|It tastes terrible, and it tells you so.
octopus|camo|It was a rock a moment ago.|regrow 2|Every arm has a mind of its own.
squid|dodge 1|An eye the size of a dinner plate.|bite 1|The arms arrive before the squid does.
jellyfish|regrow 1|No heart, no brain, no worries.|venom 3|Do not touch the strings.
snail|armor 4|It carries the house along.|regrow 2|It could cross a razor blade unhurt.
starfish|spines 3|The skin is all little thorns.|slow|One metre a minute, flat out.
earthworm|regrow 3|It eats the ground and leaves gardens.|camo|Five hearts, all underground.
anemone|venom 2|A flower that eats fish.|slow|It picked a rock. It stays.
ammonite|armor 6|A new room for every year.|dodge 3|It leaves backwards, in a hurry.
scalysnail|armor 2|The shell is plated with iron.|slow|An iron foot is a heavy foot.
vampiresquid|camo|It pulls its own cloak over its head.|spines 11|The cloak is lined with spikes.
dumbo|dodge 3|It flies, more or less, with its ears.|regrow 5|It swallows its dinner whole.
tubeworm|regrow 1|No mouth. It lives on chemistry.|slow|It has not moved since it was small.`;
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
 [all.slice(0,36),all.slice(36)].forEach((L,g)=>{const lo=g?5:1,n=g?5:4;
  L.sort(by(c=>c.head*1.2+c.limbs)).forEach((c,i)=>{c.weak=!g;c.atk=lo+Math.floor(i*n/36)});
  L.sort(by(c=>c.body+V(c)/50)).forEach((c,i)=>{c.hp=lo+Math.floor(i*n/36)});})}
for(const r of HALF.split('\n')){const[id,a,at,b,bt]=r.split('|'),h=(x,f)=>{const[k,n]=x.split(' ');if(!KW[k]||!!KW[k].num!==!!+n)throw Error(r);return{k,n:+n||0,f}};CARDS[id].top=h(a,at);CARDS[id].low=h(b,bt)}
for(const c of Object.values(CARDS))if(!c.top)throw Error('no halves: '+c.id);
G.WBD={KIN,KW,CARDS};
})(globalThis);
