// Warbeast: Splice. The deck. Every animal is one card with three strips (head, body, limbs).
// Row: id, name, size, head, body, limbs, then abilities by strip (h/b/l). Fame and adrenaline are worked out below, so tune only these rows.
(function(G){
const KIN={
  M:{n:'Mammal',pl:'Mammals',sub:'Mammalia: hair and milk'},
  R:{n:'Reptile or bird',pl:'Reptiles and birds',sub:'Sauropsida: birds are living dinosaurs'},
  F:{n:'Fish or amphibian',pl:'Fish and amphibians',sub:'Vertebrates that start life in water'},
  A:{n:'Arthropod',pl:'Arthropods',sub:'Arthropoda: jointed legs, outer skeleton'},
  S:{n:'Soft-body',pl:'Soft-bodies',sub:'Molluscs, worms, jellyfish and starfish: no bones'}};
const KW={
  rend:{n:'Rend',s:'head',t:'+2 when you attack'},
  venom:{n:'Venom',s:'head',t:'When you win, the loser draws no cards'},
  scent:{n:'Scent',s:'head',t:'Your foe must show its adrenaline before you choose yours'},
  shell:{n:'Shell',s:'body',t:'+2 when you are attacked'},
  spines:{n:'Spines',s:'body',t:'Whoever beats you discards 2 cards'},
  regrow:{n:'Regrow',s:'body',t:'When you lose, draw 2 extra cards'},
  flight:{n:'Flight',s:'limbs',t:'Size never counts against you'},
  swift:{n:'Swift',s:'limbs',t:'You win ties'},
  shed:{n:'Shed',s:'limbs',t:'When you lose, you choose which part goes'}};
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
  CARDS[id]={id,n,kin,size,head:+h,body:+b,limbs:+l,kw:{head:kh||'',body:kb||'',limbs:kl||''}}}
// Fame (what a part is worth as a trophy) and adrenaline (what the whole card adds when burned in a fight) are opposites:
// strong animals are trophies people come after, weak ones are fuel. Ranked, so the deck always holds an even spread.
{const rank=Object.values(CARDS).map(c=>({c,v:c.head+c.body+c.limbs+Math.max(c.head,c.body,c.limbs)*.6+Object.values(c.kw).filter(Boolean).length*1.6})).sort((a,b)=>a.v-b.v||(a.c.id<b.c.id?-1:1));
 rank.forEach(({c},i)=>{const u=i/rank.length;c.fame=u<.4?1:u<.78?2:3;c.adr=6-Math.floor(u*6)})}
// The wild: twelve bosses. id, name, kin, size, power, fame
const BOSS={};
for(const r of `dodo|Dodo|R|S|17|2
arthropleura|Arthropleura|A|M|19|2
haast|Haast's eagle|R|S|19|2
smilodon|Smilodon|M|M|20|3
cavebear|Cave bear|M|L|21|3
titanoboa|Titanoboa|R|M|22|3
colossalsquid|Colossal squid|S|L|22|3
megatherium|Megatherium|M|L|22|3
mosasaurus|Mosasaurus|R|M|23|4
mammoth|Woolly mammoth|M|L|23|4
trex|Tyrannosaurus|R|L|24|5
megalodon|Megalodon|F|L|24|5`.split('\n')){const[id,n,k,size,pow,fame]=r.split('|');BOSS[id]={id,n,kin:k,size,pow:+pow,fame:+fame,boss:1}}
G.WBD={KIN,KW,CARDS,BOSS,SLOTS:['head','body','limbs'],SIZE:{S:'Small',M:'Medium',L:'Large'},BEATS:{S:'L',L:'M',M:'S'}};
})(globalThis);
