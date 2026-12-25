// Every question in the game. QB.make(area, level) gives { q, a, wrong, why, topic }.
// Areas: maths, english, world. Levels: 0 Seedling (Years 1 and 2), 1 Blossom (Years 3 and 4), 2 Starlight (Year 5 and up), 3 stretch.
const QB = (() => {
// Every skill makes a question: { q, a, wrong: [..], why }. lv is 1 (Year 4), 2 (Year 5) or 3 (stretch).
const rnd = n => Math.floor(Math.random() * n), between = (a, b) => a + rnd(b - a + 1), pickOne = a => a[rnd(a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = rnd(i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const comma = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const uniq = (a, list) => [...new Set(list.map(String))].filter(x => x !== String(a));
const nums = (a, list, fmt = String) => { // three believable wrong numbers, never negative or repeated
  const out = [...new Set(list)].filter(x => x !== a && x > 0 && Number.isFinite(x)); let d = 1;
  while (out.length < 3) { for (const x of [a + d, a - d]) if (x > 0 && !out.includes(x)) out.push(x); d++; }
  return shuffle(out.slice(0, 3)).map(fmt);
};
const clock12 = m => { m = ((m % 720) + 720) % 720; return `${Math.floor(m / 60) || 12}:${String(m % 60).padStart(2, '0')}`; };
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const roman = n => { let s = ''; for (const [v, r] of [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { s += r; n -= v; } return s; };

const HOMO = [
  ['The dog wagged _ tail.', 'its', ["it's", 'its\''], "\"It's\" always means \"it is\" or \"it has\". A tail belongs to the dog, so use \"its\"."],
  ['They left _ coats on the bus.', 'their', ['there', "they're"], '"Their" means it belongs to them.'],
  ['Put the box over _.', 'there', ['their', "they're"], '"There" is a place. It has the word "here" inside it.'],
  ['I think _ going to win!', "they're", ['their', 'there'], '"They\'re" is short for "they are".'],
  ['Can you _ the music?', 'hear', ['here', 'hare'], 'You hear with your ear. Look for "ear" inside "hear".'],
  ['We walked _ the forest.', 'through', ['threw', 'thorough'], '"Threw" is what you did with a ball.'],
  ['She _ the ball to me.', 'threw', ['through', 'thrown'], '"Through" means from one side to the other.'],
  ['I do not know _ bag this is.', 'whose', ["who's", 'whos'], '"Who\'s" means "who is".'],
  ['Is that _ bike?', 'your', ["you're", 'yore'], '"You\'re" means "you are".'],
  ['Everyone came _ Tom.', 'except', ['accept', 'expect'], '"Accept" means to say yes to something.'],
  ['The king will _ for fifty years.', 'reign', ['rain', 'rein'], 'A king or queen reigns. Rain is wet, and reins are for horses.'],
  ['We had a _ of cake each.', 'piece', ['peace', 'peas'], 'A piece of pie! "Pie" is inside "piece".'],
  ['The brave _ rode a horse.', 'knight', ['night', 'nite'], 'The knight in armour has a silent k.'],
  ['The _ was sunny all week.', 'weather', ['whether', 'wether'], '"Whether" is used when there is a choice.'],
];
const HOMO2 = [
  ['The loud noise did not _ her.', 'affect', ['effect', 'infect'], '"Affect" is usually the verb. "Effect" is usually the noun.'],
  ['He gave me good _.', 'advice', ['advise', 'advize'], '"Advice" is the noun. "Advise" is the verb.'],
  ['The bride walked down the _.', 'aisle', ['isle', "I'll"], 'An "isle" is an island.'],
  ['We ate ice cream for _.', 'dessert', ['desert', 'deserts'], 'Dessert has two s letters because you want seconds!'],
  ['The car stood _ at the lights.', 'stationary', ['stationery', 'stationry'], 'Stationary with an a: not moving, like a parked car. Stationery with an e: envelopes.'],
  ['The _ of my school is kind.', 'principal', ['principle', 'princapal'], 'The principal is a person: your pal!'],
];
const CLASS = [ // sentence, word, class
  ['The enormous whale splashed.', 'enormous', 'adjective'], ['Mia ran quickly up the steps.', 'quickly', 'adverb'], ['The rabbit hid under the hedge.', 'under', 'preposition'], ['The rabbit hid under the hedge.', 'hid', 'verb'],
  ['The old castle has a tower.', 'castle', 'noun'], ['The old castle has a tower.', 'old', 'adjective'], ['We climbed carefully.', 'carefully', 'adverb'], ['They found a golden key.', 'They', 'pronoun'],
  ['The cat slept on my bed.', 'on', 'preposition'], ['Sam gave her a present.', 'her', 'pronoun'], ['A dolphin leapt over the wave.', 'leapt', 'verb'], ['The music was very loud.', 'music', 'noun'],
];
const CLASSWHY = { adjective: 'An adjective describes a noun.', adverb: 'An adverb tells you how, when or where something happens.', preposition: 'A preposition tells you where or when, such as under, on or before.', verb: 'A verb is a doing or being word.', noun: 'A noun names a person, place or thing.', pronoun: 'A pronoun stands in for a noun, such as he, they or it.' };
const SYN = [
  ['enormous', 'huge', ['tiny', 'noisy', 'pretty']], ['ancient', 'very old', ['very new', 'very big', 'very fast']], ['furious', 'very angry', ['very tired', 'very happy', 'very shy']], ['rapid', 'fast', ['slow', 'wet', 'round']],
  ['timid', 'shy', ['brave', 'loud', 'greedy']], ['glimpse', 'a quick look', ['a loud shout', 'a long walk', 'a small bite']], ['fragile', 'easily broken', ['very strong', 'very heavy', 'very tasty']], ['peculiar', 'strange', ['normal', 'purple', 'perfect']],
  ['exhausted', 'very tired', ['very excited', 'very hungry', 'very late']], ['gleaming', 'shining', ['smelling', 'melting', 'hiding']], ['vanish', 'disappear', ['paint', 'arrive', 'shrink']], ['cautious', 'careful', ['careless', 'cheerful', 'cold']],
];
const SYN2 = [
  ['reluctant', 'not keen to do it', ['very excited', 'nearly finished', 'easy to see']], ['abundant', 'more than enough', ['very rare', 'left behind', 'quite small']], ['conceal', 'hide', ['show', 'freeze', 'open']], ['persevere', 'keep on trying', ['give up', 'run away', 'ask for more']],
  ['transparent', 'see-through', ['very bright', 'very thick', 'upside down']], ['hostile', 'unfriendly', ['welcoming', 'sleepy', 'expensive']], ['vast', 'extremely large', ['extremely thin', 'extremely cold', 'extremely quiet']], ['inquisitive', 'curious', ['bored', 'rude', 'invisible']],
];
const PUNC = [
  ['Which one is correct?', "The girl's bag is red.", ['The girls bag is red.', "The girls bag's red.", "The girl's bag i's red."], "One girl owns the bag, so it is girl's."],
  ['Which one means "do not"?', "don't", ["do'nt", 'dont', "d'ont"], 'The apostrophe goes where the o is missing.'],
  ['Which one means "could not"?', "couldn't", ["could'nt", 'couldnt', "couldn'ot"], 'The apostrophe goes where the o is missing.'],
  ['Which one is correct?', '"Come here!" said Mum.', ['"Come here! said Mum."', 'Come "here!" said Mum.', '"Come here" said Mum!'], 'Speech marks go around only the words that are spoken, and the ! goes inside.'],
  ['Which one uses commas correctly?', 'I like apples, pears and plums.', ['I like, apples pears and plums.', 'I like apples pears, and, plums.', 'I, like apples pears and plums.'], 'Commas go between things in a list.'],
  ['Which one needs a question mark?', 'Where is my shoe', ['I lost my shoe', 'What a lovely shoe', 'Pick up that shoe'], 'It asks something, so it ends with a question mark.'],
  ['Two dogs share a bowl. Which is correct?', "the dogs' bowl", ["the dog's bowl", 'the dogs bowl', "the dogs bowl's"], "When more than one dog owns it, the apostrophe goes after the s."],
  ['Which one has a comma in the right place?', 'After lunch, we played outside.', ['After, lunch we played outside.', 'After lunch we, played outside.', 'After lunch we played, outside.'], 'The comma comes after the opening part that says when.'],
];
const FIX = [['happy', 'un', 'not happy'], ['possible', 'im', 'not possible'], ['visible', 'in', 'not visible'], ['regular', 'ir', 'not regular'], ['legal', 'il', 'not legal'], ['appear', 'dis', 'go out of sight'], ['build', 're', 'build again'], ['understand', 'mis', 'understand wrongly'], ['agree', 'dis', 'not agree'], ['marine', 'sub', 'a boat that goes under the sea'], ['star', 'super', 'a very famous star']];

const SCI = [
  ['What is it called when water turns into a gas?', 'evaporation', ['freezing', 'melting', 'condensation'], 'Puddles evaporate on a warm day.'],
  ['What is it called when a gas cools into a liquid?', 'condensation', ['evaporation', 'melting', 'freezing'], 'Water drops on a cold window are condensation.'],
  ['At what temperature does water freeze?', '0°C', ['10°C', '50°C', '100°C'], 'Water freezes at 0°C and boils at 100°C.'],
  ['Which teeth are best for biting into an apple?', 'incisors', ['molars', 'premolars', 'gums'], 'Incisors are the sharp teeth at the front. Molars grind.'],
  ['Which teeth grind up food at the back?', 'molars', ['incisors', 'canines', 'gums'], 'Molars are wide and flat, so they are good at grinding.'],
  ['Where does food go straight after you swallow it?', 'down the oesophagus', ['into the lungs', 'into the heart', 'into the brain'], 'The oesophagus is the tube to your stomach.'],
  ['What makes every sound?', 'vibrations', ['light', 'heat', 'magnets'], 'Something has to shake, or vibrate, to make a sound.'],
  ['A drum is hit harder. What happens to the sound?', 'It gets louder', ['It gets quieter', 'It gets higher', 'It stops'], 'Bigger vibrations make a louder sound.'],
  ['Which of these lets electricity flow through it?', 'copper', ['wood', 'plastic', 'rubber'], 'Metals are good conductors.'],
  ['What do we call an animal with no backbone?', 'an invertebrate', ['a vertebrate', 'a mammal', 'a reptile'], 'Insects, snails and jellyfish are invertebrates.'],
  ['A plant makes its own food. What is it called in a food chain?', 'a producer', ['a predator', 'prey', 'a consumer'], 'Food chains start with a producer.'],
  ['Which one is an amphibian?', 'a frog', ['a lizard', 'a shark', 'a bat'], 'Amphibians start life in water and can later live on land.'],
];
const SCI2 = [
  ['How long does the Earth take to go around the Sun?', 'about 365 days', ['about 1 day', 'about 28 days', 'about 10 years'], 'One trip around the Sun is one year.'],
  ['Why do we have day and night?', 'The Earth spins', ['The Sun goes out', 'The Moon blocks the Sun', 'The Sun goes around the Earth'], 'The Earth spins once every 24 hours.'],
  ['Which planet is closest to the Sun?', 'Mercury', ['Venus', 'Mars', 'Earth'], 'Mercury, Venus, Earth, Mars is the order from the Sun.'],
  ['Which planet is the biggest?', 'Jupiter', ['Saturn', 'Earth', 'Neptune'], 'All the other planets could fit inside Jupiter!'],
  ['Which force pulls you back down when you jump?', 'gravity', ['friction', 'magnetism', 'air resistance'], 'Gravity pulls things towards the centre of the Earth.'],
  ['Which force slows a parachute?', 'air resistance', ['gravity', 'magnetism', 'electricity'], 'Air pushes up against the parachute as it falls.'],
  ['A caterpillar changes into a butterfly. What is this called?', 'metamorphosis', ['evaporation', 'pollination', 'digestion'], 'It means a big change of body shape.'],
  ['Which change cannot be undone?', 'burning wood', ['melting ice', 'freezing water', 'mixing sand and water'], 'Ash can never be turned back into wood.'],
];
const GEO = [
  ['What is the capital of Scotland?', 'Edinburgh', ['Glasgow', 'Cardiff', 'Belfast'], 'Glasgow is bigger, but Edinburgh is the capital.'],
  ['What is the capital of Wales?', 'Cardiff', ['Swansea', 'Belfast', 'Edinburgh'], 'Cardiff is in the south of Wales.'],
  ['Which is the largest ocean?', 'Pacific', ['Atlantic', 'Indian', 'Arctic'], 'The Pacific covers about a third of the Earth.'],
  ['Which continent is Egypt in?', 'Africa', ['Asia', 'Europe', 'South America'], 'Most of Egypt is in north-east Africa.'],
  ['Which continent is Brazil in?', 'South America', ['Africa', 'Europe', 'North America'], 'It is the biggest country in South America.'],
  ['What is the imaginary line around the middle of the Earth?', 'the equator', ['the North Pole', 'the horizon', 'the border'], 'Places near the equator are hot.'],
  ['Which is the coldest continent?', 'Antarctica', ['Europe', 'Asia', 'Africa'], 'Antarctica is at the South Pole.'],
  ['You face north and turn right. Which way are you facing?', 'east', ['west', 'south', 'north'], 'Never Eat Shredded Wheat: north, east, south, west.'],
  ['What is hot, melted rock called when it comes out of a volcano?', 'lava', ['magma', 'ash', 'marble'], 'It is magma underground and lava once it is out.'],
  ['What do we call the place where a river meets the sea?', 'the mouth', ['the source', 'the bank', 'the waterfall'], 'A river starts at its source and ends at its mouth.'],
  ['Which people built Hadrian\'s Wall?', 'the Romans', ['the Vikings', 'the Victorians', 'the Tudors'], 'It was built when Emperor Hadrian ruled.'],
  ['Where did the Vikings come from?', 'Scandinavia', ['Italy', 'Egypt', 'Spain'], 'That is Norway, Sweden and Denmark today.'],
];
const bag = {}; // deals each bank like a pack of cards, so facts do not repeat until all have been seen
const deal = (id, list) => { if (!bag[id]?.length) bag[id] = shuffle(list); return bag[id].pop(); };
const fromBank = ([q, a, wrong, why]) => ({ q, a, wrong, why });

const SKILLS = {
  tables: { name: 'Times tables', area: 'maths', short: true, make(lv, weak) {
    let [x, y] = weak || [between(lv > 1 ? 6 : 3, 12), between(3, 12)]; if (Math.random() < .5) [x, y] = [y, x]; const a = x * y;
    if (lv > 1 && Math.random() < .3) { const k = between(2, 9); return { q: `${x * 10} × ${k}`, a: String(x * 10 * k), wrong: nums(x * 10 * k, [x * k, x * k * 100, (x + 1) * 10 * k, x * 10 * (k + 1)]), why: `${x} × ${k} is ${x * k}. Then make it ten times bigger.` }; }
    return { q: `${x} × ${y}`, a: String(a), wrong: nums(a, shuffle([a + x, a - x, a + y, a - y, a + 10, a - 2])), why: `${x} × ${y - 1} is ${x * (y - 1)}. Add one more ${x} to get ${a}.`, fact: [Math.min(x, y), Math.max(x, y)].join('x') }; } },
  divide: { name: 'Division', area: 'maths', short: true, make(lv) {
    const x = between(3, 12), y = between(3, 12), a = y;
    if (lv > 1 && Math.random() < .5) { const r = between(1, x - 1); return { q: `What is left over? ${x * y + r} ÷ ${x}`, a: String(r), wrong: nums(r, [r + 1, r - 1, r + 2]), why: `${x} × ${y} is ${x * y}. That leaves ${r}.` }; }
    return { q: `${x * y} ÷ ${x}`, a: String(a), wrong: nums(a, [a + 1, a - 1, a + 2]), why: `Think: ${x} times what makes ${x * y}? ${x} × ${y} = ${x * y}.` }; } },
  addsub: { name: 'Adding and taking away', area: 'maths', short: true, make(lv) {
    const big = lv > 1 ? 900 : 300, x = between(60, big), y = between(25, big / 2);
    if (Math.random() < .5) { const a = x + y; return { q: `${x} + ${y}`, a: String(a), wrong: nums(a, [a + 10, a - 10, a - 100, a + 1]), why: `Add the hundreds, then the tens, then the ones: ${a}.` }; }
    const a = x; return { q: `${x + y} − ${y}`, a: String(a), wrong: nums(a, [a + 10, a - 10, a + 100, a - 1]), why: `Check by adding: ${a} + ${y} = ${x + y}.` }; } },
  place: { name: 'Place value and rounding', area: 'maths', short: true, make(lv) {
    if (Math.random() < .5) { const d = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, lv > 1 ? 6 : 4), i = rnd(d.length - 1), p = 10 ** (d.length - 1 - i), a = d[i] * p; return { q: `What is the ${d[i]} worth in ${comma(+d.join(''))}?`, a: comma(a), wrong: nums(a, shuffle([a / 10, a * 10, a * 100, a >= 100 ? a / 100 : a * 1000]), comma), why: `Count the places from the right. The ${d[i]} is worth ${comma(a)}.` }; }
    const to = pickOne(lv > 1 ? [100, 1000, 10000] : [10, 100, 1000]); let n = between(to + 1, to * 9); if (n % to === 0) n++; const a = Math.round(n / to) * to; return { q: `Round ${comma(n)} to the nearest ${comma(to)}`, a: comma(a), wrong: nums(a, [a + to, a - to, a + 2 * to], comma), why: `${comma(n)} is between ${comma(Math.floor(n / to) * to)} and ${comma(Math.ceil(n / to) * to)}. It is closer to ${comma(a)}. Halfway always rounds up.` }; } },
  fractions: { name: 'Fractions', area: 'maths', short: true, make(lv) {
    const t = rnd(lv > 1 ? 4 : 3);
    if (t === 0) { const d = pickOne([3, 4, 5, 6, 8, 10]), n = lv > 1 ? between(2, d - 1) : 1, k = between(2, 9), a = n * k; return { q: `${n}/${d} of ${d * k}`, a: String(a), wrong: nums(a, [a + k, a + 1, d * k - a, a + 2]), why: `${d * k} ÷ ${d} = ${k}${n > 1 ? `. Then ${k} × ${n} = ${a}` : ''}.` }; }
    if (t === 1) { let d = between(3, 9), n = between(1, d - 1); const g = gcd(n, d); n /= g; d /= g; const k = between(2, 4); return { q: `Which is the same as ${n}/${d}?`, a: `${n * k}/${d * k}`, wrong: shuffle(uniq(`${n * k}/${d * k}`, [`${n + k}/${d + k}`, `${n * k}/${d * k + 1}`, `${n * k + 1}/${d * k}`, `${n * k}/${d * k + 3}`]).slice(0, 3)), why: `Multiply the top and the bottom by ${k}.` }; }
    if (t === 2) { const d = between(5, 12), x = between(1, d - 3), y = between(1, d - 1 - x), a = `${x + y}/${d}`; return { q: `${x}/${d} + ${y}/${d}`, a, wrong: shuffle(uniq(a, [`${x + y}/${2 * d}`, `${x + y + 1}/${d}`, `${x * y + x + y + 1}/${d}`, `${x + y}/${d + 1}`])).slice(0, 3), why: `The bottom number stays the same. ${x} + ${y} = ${x + y}.` }; }
    const [n, p] = pickOne([['1/2', 50], ['1/4', 25], ['3/4', 75], ['1/10', 10], ['1/5', 20], ['2/5', 40], ['7/10', 70]]); return { q: `${n} as a percentage`, a: `${p}%`, wrong: nums(p, shuffle([12, 30, 45, 60, 80, 35]), x => x + '%'), why: `Per cent means out of 100. ${n} of 100 is ${p}.` }; } },
  decimals: { name: 'Decimals', area: 'maths', short: true, make(lv) {
    if (Math.random() < .5) { const w = between(1, 9), a = `${w}.${between(6, 9)}`, o = [`${w}.${between(1, 5)}${between(1, 9)}`, `${w}.0${between(1, 9)}`, `${w}.${between(1, 5)}`]; return { q: 'Which is the biggest?', a, wrong: uniq(a, o), why: 'Look at the tenths first. A longer decimal is not always bigger.' }; }
    const n = between(11, 98), k = lv > 1 ? pickOne([10, 100]) : 10, a = n / k; return { q: `${n} ÷ ${k}`, a: String(a), wrong: shuffle(uniq(a, [n * k, n / k / 10, n / k * 10, `${n}.${k}`].map(x => typeof x === 'number' ? +x.toFixed(4) : x))).slice(0, 3), why: `Dividing by ${k} moves each digit ${k === 10 ? 'one place' : 'two places'} to the right.` }; } },
  time: { name: 'Time', area: 'maths', make(lv) {
    if (Math.random() < .5) { const h = between(13, 22), m = pickOne([5, 10, 15, 20, 30, 45, 50]), a = clock12(h * 60 + m) + ' pm'; return { q: `What is ${h}:${String(m).padStart(2, '0')} on a 12-hour clock?`, a, wrong: uniq(a, [clock12((h - 1) * 60 + m) + ' pm', clock12(h * 60 + m) + ' am', clock12((h + 1) * 60 + m) + ' pm']), why: `Take away 12 from ${h}.` }; }
    const s = between(1, 11) * 60 + pickOne([15, 25, 30, 35, 45, 50]), l = lv > 1 ? pickOne([75, 85, 95, 110]) : pickOne([20, 25, 35, 40, 50]), a = clock12(s + l); return { q: `A film starts at ${clock12(s)} and lasts ${l} minutes. When does it end?`, a, wrong: uniq(a, [clock12(s + l + 10), clock12(s + l - 10), clock12(s + l + 60)]), why: `First jump to the next hour, ${clock12(Math.ceil((s + 1) / 60) * 60)}, then add on what is left.` }; } },
  money: { name: 'Money', area: 'maths', make(lv) {
    const n = lv > 1 ? between(3, 6) : 2, c = between(5, 15) * 10 + (lv > 1 ? 5 : 0), pay = Math.ceil((n * c + 1) / 500) * 500, a = pay - n * c, f = p => '£' + (p / 100).toFixed(2); return { q: `${n} hats cost ${f(c)} each. You pay with ${pay / 100 === 5 ? 'a £5 note' : pay / 100 === 10 ? 'a £10 note' : '£' + pay / 100}. How much change?`, a: f(a), wrong: nums(a, [a + 10, a + 100, a - 10, pay - c], f), why: `${n} × ${f(c)} is ${f(n * c)}. Count up from there to £${pay / 100}.` }; } },
  shape: { name: 'Shape and measure', area: 'maths', make(lv) {
    const t = rnd(lv > 1 ? 4 : 3), w = between(3, 12), h = between(2, w - 1);
    if (t === 0) { const a = 2 * (w + h); return { q: `A rectangle is ${w} cm long and ${h} cm wide. What is the distance all the way round?`, a: a + ' cm', wrong: nums(a, [w * h, w + h, a + 2], x => x + ' cm'), why: `Add all four sides: ${w} + ${h} + ${w} + ${h} = ${a}.` }; }
    if (t === 1) { const a = w * h; return { q: `A rug is ${w} m long and ${h} m wide. What is its area?`, a: a + ' m²', wrong: nums(a, [2 * (w + h), w + h, a + w], x => x + ' m²'), why: `Area is length times width: ${w} × ${h} = ${a}.` }; }
    if (t === 2) return fromBank(deal('shape', [['What is an angle smaller than a right angle called?', 'acute', ['obtuse', 'straight', 'reflex'], 'A cute little angle is acute.'], ['How many sides does a hexagon have?', '6', ['5', '7', '8'], 'Hexagon and six both have an x.'], ['How many centimetres are in 3 metres?', '300', ['30', '3,000', '103'], 'There are 100 cm in 1 m.'], ['How many grams are in 2 kilograms?', '2,000', ['200', '20', '20,000'], 'There are 1,000 g in 1 kg.'], ['Which triangle has three equal sides?', 'equilateral', ['isosceles', 'scalene', 'right-angled'], 'Equilateral sounds like equal.'], ['What is an angle bigger than a right angle but less than a straight line?', 'obtuse', ['acute', 'reflex', 'right'], 'Obtuse angles are between 90° and 180°.']]));
    const x = between(4, 14) * 10, a = 180 - x; return { q: `Two angles make a straight line. One is ${x}°. What is the other?`, a: a + '°', wrong: nums(a, [a + 10, 360 - x, a - 10], z => z + '°'), why: `A straight line is 180°. 180 − ${x} = ${a}.` }; } },
  numbers: { name: 'Number patterns', area: 'maths', short: true, make(lv) {
    const t = rnd(lv > 1 ? 4 : 3);
    if (t === 0) { const n = between(4, lv > 1 ? 99 : 39), a = roman(n); return Math.random() < .5 ? { q: `${a} in Roman numerals is...`, a: String(n), wrong: nums(n, shuffle([n + 1, n - 1, n + 10, n + 5, n - 2])), why: 'I = 1, V = 5, X = 10, L = 50. A smaller letter in front means take it away.' } : { q: `Write ${n} in Roman numerals`, a, wrong: uniq(a, [n + 1, n - 1, n + 5, n + 10].map(roman)).slice(0, 3), why: 'I = 1, V = 5, X = 10, L = 50. A smaller letter in front means take it away.' }; }
    if (t === 1) { const k = pickOne([6, 7, 9, 25, 50]), s = k * between(1, 6), a = s + 3 * k; return { q: `What comes next? ${s}, ${s + k}, ${s + 2 * k}`, a: String(a), wrong: nums(a, [a + k, a + 1, a - 1, a + 5]), why: `It goes up by ${k} each time.` }; }
    if (t === 2) { const x = between(1, 6), y = between(x + 1, x + 7), a = x - y; return { q: `${x} − ${y}`, a: '−' + -a, wrong: shuffle([String(-a), '−' + (-a + 1), '0']), why: `Count back past zero. You go ${-a} below zero.` }; }
    if (Math.random() < .5) { const n = between(4, 12); return { q: `${n} squared`, a: String(n * n), wrong: nums(n * n, [n * 2, n * n + n, n * (n - 1)]), why: `Squared means times itself: ${n} × ${n}.` }; }
    const a = pickOne([11, 13, 17, 19, 23, 29]); return { q: 'Which is a prime number?', a: String(a), wrong: shuffle(['9', '15', '21', '27', '33', '39']).slice(0, 3), why: 'A prime number can only be divided by 1 and itself. The others are all in the 3 times table.' }; } },
  spell: { name: 'Spelling', area: 'english' },
  homophones: { name: 'Words that sound alike', area: 'english', make: lv => { const [q, a, wrong, why] = deal('h' + (lv > 1), lv > 1 ? [...HOMO, ...HOMO2] : HOMO); return { q: q.replace('_', '____'), a, wrong, why }; } },
  grammar: { name: 'Word types', area: 'english', make() { const [s, w, a] = deal('c', CLASS); return { q: `${s} What type of word is "${w}"?`, a, wrong: shuffle(Object.keys(CLASSWHY).filter(k => k !== a)).slice(0, 3), why: CLASSWHY[a] }; } },
  vocab: { name: 'Word meanings', area: 'english', make: lv => { const [w, a, wrong] = deal('v' + (lv > 1), lv > 1 ? [...SYN, ...SYN2] : SYN); return { q: `What does "${w}" mean?`, a, wrong, why: `${w[0].toUpperCase() + w.slice(1)} means ${a}.` }; } },
  punctuation: { name: 'Punctuation and prefixes', area: 'english', make() { if (Math.random() < .55) return fromBank(deal('p', PUNC)); const [w, a, m] = deal('f', FIX); return { q: `Which letters go in front of "${w}" to make: ${m}?`, a, wrong: shuffle(['un', 'dis', 'im', 're', 'mis', 'sub'].filter(p => p !== a && !(w === 'marine' && p === 'un') && !(w === 'agree' && p === 'un'))).slice(0, 3), why: `${a} + ${w} = ${a + w}.` }; } },
  science: { name: 'Science', area: 'world', make: lv => fromBank(deal('s' + (lv > 1), lv > 1 ? [...SCI, ...SCI2] : SCI)) },
  world: { name: 'Places and the past', area: 'world', make: () => fromBank(deal('g', GEO)) },
};
const AREAS = { maths: 'Maths', english: 'English', world: 'Science and the world' };

// Spelling: word|sentence. Group 1 is from the Year 3 and 4 list, group 2 from Year 5 and 6.
const WORDS = {};
[`accident|I spilt the paint by _.
address|Write your _ on the envelope.
answer|Do you know the _?
appear|A rainbow will _ after the rain.
believe|I _ you can do it.
bicycle|She rode her _ to school.
breathe|Fish _ under the water.
busy|The shop was very _ today.
calendar|Mark the date on the _.
caught|I _ the ball with one hand.
centre|The toffee has a soft _.
century|There are 100 years in a _.
certain|Are you _ that is the right way?
circle|We all sat in a _.
decide|I can't _ which cake to have.
describe|Can you _ the missing dog?
different|My socks are _ colours.
difficult|That was a _ jump.
disappear|The magician made the rabbit _.
early|We got up _ to see the sunrise.
earth|The _ goes around the sun.
eight|A spider has _ legs.
enough|Have you had _ to eat?
exercise|Running is good _.
famous|She met a _ singer.
favourite|Strawberry is my _ flavour.
February|The month after January is _.
forward|Take one step _.
friend|My best _ is coming to tea.
guard|The _ stood by the palace gate.
guide|The _ showed us the caves.
heart|My _ was beating fast.
height|We measured the _ of the tree.
history|We learned about Romans in _.
imagine|Can you _ living on the moon?
important|It is _ to brush your teeth.
island|We sailed to a tiny _.
knowledge|A library is full of _.
library|I borrowed a book from the _.
minute|There are sixty seconds in a _.
naughty|The _ puppy ate my slipper.
notice|Did you _ my new shoes?
often|We _ go swimming on Sundays.
ordinary|It was just an _ day.
peculiar|There was a _ smell in the cave.
perhaps|_ it will snow tomorrow.
popular|Football is a _ game.
potatoes|We had roast _ for dinner.
probably|It will _ rain later.
promise|I _ to keep your secret.
quarter|She ate a _ of the pizza.
remember|Did you _ your lunch?
separate|Keep the red and blue bricks _.
strange|I heard a _ noise.
surprise|The party was a big _.
though|It was sunny, even _ it was cold.
through|The train went _ a tunnel.
weight|Guess the _ of the giant cake.
woman|The _ waved from the window.`,
`achieve|You can _ anything if you practise.
ancient|We saw an _ temple.
awkward|There was an _ silence.
bargain|This coat was a real _.
bruise|I have a purple _ on my knee.
curiosity|Her _ led her to the secret door.
desperate|He was _ for a drink of water.
environment|We must look after the _.
excellent|That was an _ catch!
foreign|He can speak a _ language.
interrupt|Please do not _ me.
lightning|The _ lit up the sky.
marvellous|What a _ surprise!
mischievous|The _ monkey stole my hat.
muscle|Your heart is a _.
necessary|Is it _ to bring a coat?
neighbour|Our _ has a black cat.
queue|There was a long _ for the ride.
rhyme|Cat and hat _.
rhythm|Clap along to the _.
stomach|My _ is rumbling.
temperature|The _ dropped below zero.
vegetable|A carrot is a _.
yacht|The _ sailed across the bay.`].forEach((b, i) => b.split('\n').forEach(l => { const [word, clue] = l.split('|'); WORDS[word] = { word, clue, tier: i + 1 }; }));

// More questions, added to the lists in questions.js. Format: question | answer | wrong, wrong, wrong | why
const rowsOf = t => t.trim().split('\n').map(l => { const [q, a, w, why] = l.split('|'); return [q, a, w.split(';'), why]; });
SCI.push(...rowsOf(`
What are the three states of matter?|solid, liquid and gas|hot, warm and cold;wood, metal and glass;rock, sand and soil|Ice is a solid, water is a liquid and steam is a gas.
Which of these is a liquid?|orange juice|a brick;the air;a spoon|A liquid can be poured and takes the shape of its cup.
What happens to ice when it warms up?|It melts|It freezes;It evaporates straight away;It gets harder|Melting changes a solid into a liquid.
At what temperature does water boil?|100°C|0°C;50°C;500°C|Water boils at 100°C and freezes at 0°C.
Which part of the water cycle makes clouds?|condensation|melting;freezing;digestion|Water vapour cools and turns into tiny drops, which make clouds.
Where is most of your food broken down with acid?|the stomach|the lungs;the brain;the bones|Your stomach is a stretchy bag that mashes food with acid.
Which teeth are pointed and good for tearing?|canines|molars;incisors;premolars|Dogs and lions have big canines for tearing meat.
How many permanent teeth can an adult have?|32|12;20;50|Children have 20 milk teeth first.
Which of these is worst for your teeth?|fizzy drinks|carrots;cheese;water|Sugar and acid damage the outside of your teeth.
Which part of your body do you hear with?|your ears|your nose;your elbows;your tongue|Sound makes your eardrum vibrate.
You move further from a radio. What happens to the sound?|It gets quieter|It gets louder;It gets higher;It stays the same|Sound gets fainter as it spreads out.
A guitar string is made tighter. What happens to its note?|It gets higher|It gets lower;It stops;It gets heavier|Tight strings vibrate faster, which makes a higher note.
Which material is an electrical insulator?|plastic|copper;iron;silver|Plastic covers wires so we do not get a shock.
What does a switch do in a circuit?|opens or closes the circuit|makes electricity;stores light;makes the bulb bigger|Electricity only flows when the circuit is closed.
What gives power to a torch?|a battery|a bulb;a switch;a wire|The battery pushes electricity round the circuit.
What do we call an animal that eats only plants?|a herbivore|a carnivore;an omnivore;a predator|Cows and rabbits are herbivores.
What do we call an animal that eats plants and meat?|an omnivore|a herbivore;a carnivore;a producer|Badgers and most people are omnivores.
What is an animal that hunts other animals called?|a predator|prey;a producer;a plant|The animal it hunts is called prey.
Which animal is a mammal?|a dolphin|a shark;a penguin;a crocodile|Dolphins breathe air and feed milk to their babies.
Which animal is a reptile?|a tortoise|a frog;a mouse;an owl|Reptiles have dry, scaly skin. Tortoises, snakes and lizards are reptiles.
How many legs does an insect have?|6|4;8;10|Spiders have 8 legs, so they are not insects.
Which part of a plant takes in water from the soil?|the roots|the petals;the leaves;the seeds|Roots also hold the plant in the ground.
Which part of a plant makes most of its food?|the leaves|the roots;the petals;the stem|Leaves use sunlight to make food.
What do bees carry between flowers?|pollen|honeycomb;soil;leaves|Moving pollen helps plants to make seeds.
What is a rock with the shape of an old living thing in it called?|a fossil|a crystal;a magnet;a pebble|Fossils show us what lived long ago.
Which two magnet ends pull together?|north and south|north and north;south and south;none of them|Opposite ends attract. Matching ends push apart.
Which of these will a magnet pick up?|an iron nail|a wooden spoon;a glass marble;a plastic cup|Magnets attract iron and steel.
What is a shadow?|a place where light is blocked|a dark kind of light;a reflection;a cloud|Light travels in straight lines and cannot bend round you.`));
SCI2.push(...rowsOf(`
What is the Sun?|a star|a planet;a moon;a comet|It is the closest star to Earth.
What does the Moon travel around?|the Earth|the Sun only;Mars;the stars|It takes about a month to go round the Earth once.
How many planets are in our solar system?|8|7;9;12|Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus and Neptune.
Which planet is called the Red Planet?|Mars|Venus;Saturn;Neptune|Its rusty dust makes it look red.
Which planet is famous for its bright rings?|Saturn|Mars;Mercury;Earth|The rings are made of ice and rock.
Which force slows a sledge down on rough ground?|friction|gravity;magnetism;light|Friction happens when two surfaces rub together.
Which shape moves through water most easily?|a pointed fish shape|a flat square;a cube;a wide sheet|Streamlined shapes have less water resistance.
Which tool can help you lift a heavy weight more easily?|a pulley|a magnet;a mirror;a torch|Pulleys, levers and gears let a small force do a bigger job.
How would you separate sand from water?|filter it|use a magnet;freeze it;stir it|The filter paper traps the sand and lets the water through.
Salt is stirred into water until it vanishes. What has it done?|dissolved|melted;evaporated;burned|The salt is still there. You can get it back by evaporating the water.
Which material keeps a hot drink warm best?|a woolly cover|a metal cup;tin foil with holes;a glass plate|Wool traps air, which is a good thermal insulator.
What is the first stage of a butterfly's life?|an egg|a caterpillar;a chrysalis;an adult|Egg, caterpillar, chrysalis, butterfly.
Which animal lays eggs?|a robin|a horse;a whale;a cat|Birds lay eggs. Most mammals have live babies.`));
GEO.push(...rowsOf(`
What is the capital of England?|London|Manchester;Bristol;York|London is on the River Thames.
What is the capital of Northern Ireland?|Belfast|Dublin;Cardiff;Edinburgh|Dublin is the capital of the Republic of Ireland.
What is the capital of France?|Paris|Madrid;Rome;Berlin|The Eiffel Tower is in Paris.
What is the capital of Italy?|Rome|Paris;Athens;Lisbon|The Colosseum is in Rome.
What is the capital of Spain?|Madrid|Barcelona;Paris;Lisbon|Barcelona is a big city too, but Madrid is the capital.
How many continents are there?|7|5;6;9|Africa, Antarctica, Asia, Europe, North America, Oceania and South America.
Which is the biggest continent?|Asia|Europe;Africa;Antarctica|China, India and Japan are all in Asia.
Which ocean is between Britain and America?|Atlantic|Pacific;Indian;Southern|Ships cross the Atlantic to get to New York.
What is the highest mountain in the United Kingdom?|Ben Nevis|Snowdon;Scafell Pike;Mount Everest|Ben Nevis is in Scotland.
What is the highest mountain in the world?|Mount Everest|Ben Nevis;Mont Blanc;Kilimanjaro|It is in the Himalayas, in Asia.
Which river flows through London?|the Thames|the Severn;the Nile;the Trent|Tower Bridge crosses the Thames.
Which river flows through Egypt?|the Nile|the Amazon;the Thames;the Danube|The Ancient Egyptians farmed beside the Nile.
Where does a river begin?|its source|its mouth;its bank;its bed|The source is often a spring high in the hills.
What do we call land with water all the way round it?|an island|a valley;a desert;a hill|Great Britain is an island.
What does a map key tell you?|what the symbols mean|how old the map is;who drew it;the weather|Look in the key to find out what each little picture stands for.
What does a compass always help you find?|north|treasure;the time;the temperature|A compass needle points north.
Which place is a desert?|the Sahara|the Amazon;the Alps;the Lake District|The Sahara is in Africa. Deserts get very little rain.
Which place is a rainforest?|the Amazon|the Sahara;the Arctic;the Pennines|The Amazon is in South America.
What shakes the ground when huge pieces of the Earth's crust move?|an earthquake|a flood;a tornado;a rainbow|The pieces are called tectonic plates.
What did the Ancient Egyptians build for their pharaohs?|pyramids|castles;skyscrapers;windmills|Many pharaohs were buried in pyramids.
What did the Romans use to move water into towns?|aqueducts|canoes;pylons;windmills|Aqueducts were like bridges carrying water.
Which people lived in Britain in the Stone Age?|hunter-gatherers|the Romans;the Victorians;the Tudors|They hunted animals and gathered berries and nuts.
Which metal is made by mixing copper and tin?|bronze|iron;gold;silver|That is how the Bronze Age got its name.
What did Vikings use to sail across the sea?|longships|submarines;steamboats;canoes made of stone|Longships were fast and could sail up rivers.
Which gods lived on Mount Olympus in old stories?|the Greek gods|the Viking gods;the Egyptian gods;the Aztec gods|Zeus was their king.
Where did the first Olympic Games happen?|Greece|Italy;Egypt;Britain|They were held at Olympia nearly 3,000 years ago.`));
const GEO2 = rowsOf(`
What is the capital of Germany?|Berlin|Munich;Paris;Vienna|Berlin is in the north-east of Germany.
What is the capital of the USA?|Washington, D.C.|New York;Los Angeles;Chicago|New York is bigger, but it is not the capital.
What is the capital of Australia?|Canberra|Sydney;Melbourne;Perth|Sydney is bigger, but Canberra is the capital.
What is the capital of Japan?|Tokyo|Beijing;Kyoto;Seoul|Tokyo is one of the biggest cities in the world.
Which line of latitude is at 0°?|the equator|the Arctic Circle;the Tropic of Cancer;the South Pole|Latitude measures how far north or south you are.
Which line marks 0° longitude and runs through Greenwich?|the Prime Meridian|the equator;the Tropic of Capricorn;the Arctic Circle|World time zones are measured from it.
What is the bend in a river called?|a meander|a delta;a source;a dam|Rivers wind more as the land gets flatter.
Which layer is at the very centre of the Earth?|the core|the crust;the mantle;the soil|We live on the crust, which is the thin outside layer.
Which mountains are on the border of France and Spain?|the Pyrenees|the Alps;the Andes;the Himalayas|The Andes are in South America and the Himalayas are in Asia.
In which year was the Battle of Hastings?|1066|1666;1966;1215|William of Normandy beat King Harold.
In which year was the Great Fire of London?|1666|1066;1866;1945|It started in a bakery on Pudding Lane.
Which king had six wives?|Henry VIII|Charles I;Alfred the Great;George VI|Henry VIII was a Tudor king.
Which queen ruled Britain when the first railways spread?|Queen Victoria|Elizabeth I;Boudicca;Mary I|The Victorians built thousands of miles of railway.
Who led a rebellion against the Romans in Britain?|Boudicca|Queen Victoria;Cleopatra;Julius Caesar|Boudicca was queen of the Iceni tribe.
Which people came to Britain after the Romans left?|the Anglo-Saxons|the Victorians;the Ancient Egyptians;the Aztecs|They came from what is now Germany, Denmark and the Netherlands.
In which year did the Second World War end?|1945|1918;1939;1966|It began in 1939 and lasted six years.`);
SKILLS.world.make = lv => fromBank(deal('g' + (lv > 1), lv > 1 ? [...GEO, ...GEO2] : GEO));

HOMO.push(...rowsOf(`
I am going _ the shop.|to|too;two|"Too" means as well or more than enough. "Two" is the number.
This soup is _ hot!|too|to;two|"Too" with an extra o means more than enough.
We _ a mouse in the garden.|saw|sore;soar|"Sore" means hurting. "Soar" means to fly high.
The wind _ my hat off.|blew|blue;blow|"Blue" is a colour.
I _ the answer all along.|knew|new;gnu|"Knew" comes from "know", so it keeps the k.
The _ jumped over the gate.|deer|dear;dare|You write "Dear" at the start of a letter.
Do not _ your food.|waste|waist;wast|Your waist is where your belt goes.
The bear had bare _.|paws|pause;pores|A pause is a short stop.
Please _ me at the gate.|meet|meat;mete|You can eat meat.
We rowed the boat past the _.|quay|key;kay|A quay is where boats stop. It sounds just like "key".
The book was very _ after we painted it.|colourful|colorful;colourfull|In British spelling, colour has a u, and "full" loses an l on the end.
I ate the _ cake by myself.|whole|hole;hoal|A hole is a gap in something.`));
HOMO2.push(...rowsOf(`
She _ the team to victory.|led|lead;leed|The metal called lead sounds the same, but the past of "to lead" is "led".
The dog ran _ the postman.|past|passed;parst|"Passed" is a verb: she passed the ball.
I need to _ my piano every day.|practise|practice;practiss|In British spelling, "practise" is the verb and "practice" is the noun.
He bought pens at the _ shop.|stationery|stationary;stationry|Stationery with an e: think of envelopes.
The jury heard the _ in court.|witness|whitness;witnes|A witness is someone who saw what happened.`));
const CL = t => t.trim().split('\n').map(l => l.split('|'));
CLASS.push(...CL(`
The puppy chewed my slipper.|chewed|verb
The puppy chewed my slipper.|slipper|noun
A tiny spider ran away.|tiny|adjective
She whispered softly.|softly|adverb
The train went through the tunnel.|through|preposition
We built a sandcastle.|We|pronoun
We built a sandcastle.|sandcastle|noun
The hungry fox waited.|hungry|adjective
The hungry fox waited.|waited|verb
He often plays chess.|often|adverb
The key is behind the clock.|behind|preposition
Ella gave him the map.|him|pronoun
Lightning flashed across the sky.|across|preposition
Lightning flashed across the sky.|flashed|verb
The icy wind howled.|icy|adjective
They arrived yesterday.|yesterday|adverb`));
const V = t => t.trim().split('\n').map(l => { const [w, a, b] = l.split('|'); return [w, a, b.split(';')]; });
SYN.push(...V(`
gigantic|very big|very small;very wet;very kind
delighted|very pleased|very cross;very sleepy;very cold
whisper|speak very quietly|shout loudly;run quickly;laugh a lot
stroll|walk slowly|run fast;jump high;sit down
soggy|wet and soft|dry and hard;hot and spicy;light and fluffy
enemy|someone against you|your best friend;your teacher;a baby animal
brave|not afraid|very hungry;not clean;very late
repair|mend|break;hide;sell
scorching|very hot|very cold;very quiet;very long
mysterious|hard to explain|easy to find;full of water;good to eat
generous|happy to share|very selfish;very noisy;easily scared
ravenous|very hungry|very thirsty;very old;very neat
dash|run quickly|sleep deeply;speak slowly;climb down
feeble|weak|strong;shiny;angry`));
SYN2.push(...V(`
obstinate|stubborn|helpful;silent;graceful
rarely|not often|every day;very loudly;all at once
illuminate|light up|cover up;pull down;make colder
meticulous|very careful about details|very messy;very quick;very tall
nocturnal|active at night|active in the day;living in water;very poisonous
dismal|gloomy|cheerful;expensive;tiny
optimistic|hopeful|worried;tired;bossy
summit|the top of a mountain|the bottom of the sea;a kind of boat;a long sleep
ferocious|fierce|gentle;forgetful;flat`));
PUNC.push(...rowsOf(`
Which one means "it is"?|it's|its;its';i'ts|The apostrophe shows that the i of "is" is missing.
Which one means "we have"?|we've|wev'e;weve;we'ave|The apostrophe goes where the ha is missing.
Which one means "she will"?|she'll|shell;shel'l;sh'ell|A shell is on the beach. She'll is short for she will.
Which word needs a capital letter?|london|river;city;bridge|Names of places start with a capital letter.
Which day is written correctly?|Wednesday|wednesday;Wensday;Wednsday|Days start with a capital letter, and this one hides a silent d.
What goes at the end of this: What a huge dinosaur|!|?;,;:|It is said with surprise, so it needs an exclamation mark.
Many children own the coats. Which is correct?|the children's coats|the childrens coats;the childrens' coats;the children coat's|Children is already more than one, so just add 's.
Which is the correct plural?|wolves|wolfs;wolfes;wolfies|The f changes to ves, like leaf and leaves.
Which is the correct plural?|babies|babys;babyes;baby's|When a word ends in a consonant and y, change the y to ies.
Which sentence is in the past?|I swam in the sea.|I swim in the sea.;I will swim in the sea.;I am swimming in the sea.|Swam is the past of swim.
Which one is Standard English?|We were late.|We was late.;Us was late.;We is late.|We goes with were.
Which word is a conjunction in: I stayed in because it rained?|because|stayed;rained;it|A conjunction joins two parts of a sentence.`));

// ---------- Seedling level: Years 1 and 2 ----------
const LITTLE = {
  maths: [
    () => { const x = between(2, 10), y = between(1, 10), a = x + y; return { q: `${x} + ${y}`, a: String(a), wrong: nums(a, [a + 1, a - 1, a + 2]), why: `Start at ${Math.max(x, y)} and count on ${Math.min(x, y)}. You get to ${a}.` }; },
    () => { const x = between(6, 20), y = between(1, 5), a = x - y; return { q: `${x} − ${y}`, a: String(a), wrong: nums(a, [a + 1, a - 1, a + 2]), why: `Start at ${x} and count back ${y}. You get to ${a}.` }; },
    () => { const x = pickOne([2, 5, 10]), y = between(2, 10), a = x * y; return { q: `${y} × ${x}`, a: String(a), wrong: nums(a, [a + x, a - x, a + 1]), why: `Count up in ${x}s, ${y} times. You get to ${a}.` }; },
    () => { const x = between(2, 10); return { q: `Double ${x}`, a: String(x * 2), wrong: nums(x * 2, [x * 2 + 1, x * 2 - 2, x + 2]), why: `Double means two lots: ${x} + ${x} = ${x * 2}.` }; },
    () => { const x = between(2, 10); return { q: `Half of ${x * 2}`, a: String(x), wrong: nums(x, [x + 1, x - 1, x * 2]), why: `Two lots of ${x} make ${x * 2}, so half is ${x}.` }; },
    () => { const x = between(1, 9), t = pickOne([10, 10, 20]); return { q: `${x} + ? = ${t}`, a: String(t - x), wrong: nums(t - x, [t - x + 1, t - x - 1, t - x + 2]), why: `${x} and ${t - x} make ${t}.` }; },
    () => { const s = pickOne([2, 5, 10]), b = s * between(0, 4), a = b + 3 * s; return { q: `What comes next? ${b}, ${b + s}, ${b + 2 * s}`, a: String(a), wrong: nums(a, [a + 1, a - 1, a + s]), why: `It goes up in ${s}s.` }; },
    () => { const v = shuffle([between(11, 30), between(31, 50), between(51, 70), between(71, 99)]), a = Math.max(...v); return { q: 'Which number is the biggest?', a: String(a), wrong: v.filter(x => x !== a).map(String), why: `Look at the tens first. ${a} has the most tens.` }; },
    () => { const f = pickOne([3, 4, 5, 6]), e = between(1, f - 1); return { q: `${f} fairies sit on a branch. ${e} fly away. How many are left?`, a: String(f - e), wrong: nums(f - e, [f, f + e, f - e + 1]), why: `${f} − ${e} = ${f - e}.` }; },
    () => fromBank(deal('lsh', [['How many sides does a triangle have?', '3', ['4', '5', '6'], 'Tri means three.'], ['How many sides does a square have?', '4', ['3', '5', '6'], 'A square has 4 equal sides.'], ['How many days are in a week?', '7', ['5', '10', '12'], 'Monday to Sunday makes 7.'], ['How many pennies make 10p?', '10', ['1', '5', '100'], '10p is ten pennies.'], ['Which shape has no corners?', 'a circle', ['a square', 'a triangle', 'a rectangle'], 'A circle is one curved line.'], ['How many minutes in half an hour?', '30', ['15', '60', '12'], 'An hour is 60 minutes and half of that is 30.']])),
  ],
  english: [
    () => { const [w, a, ...x] = deal('lr', [['cat', 'hat', 'cup', 'dog', 'pen'], ['tree', 'bee', 'leaf', 'top', 'tray'], ['light', 'night', 'lamp', 'late', 'list'], ['moon', 'spoon', 'man', 'star', 'mist'], ['cake', 'snake', 'cook', 'milk', 'cup'], ['frog', 'log', 'fish', 'flag', 'leg'], ['wing', 'ring', 'wind', 'wall', 'swim'], ['star', 'car', 'stir', 'moon', 'tear'], ['boat', 'goat', 'boot', 'bat', 'sail'], ['bear', 'chair', 'beard', 'bird', 'cheer']]); return { q: `Which word rhymes with "${w}"?`, a, wrong: x, why: `${w} and ${a} end with the same sound.` }; },
    () => { const [w, a, ...x] = deal('lo', [['hot', 'cold', 'warm', 'red', 'fast'], ['big', 'small', 'tall', 'huge', 'round'], ['up', 'down', 'over', 'high', 'out'], ['happy', 'sad', 'jolly', 'glad', 'silly'], ['fast', 'slow', 'quick', 'late', 'loud'], ['wet', 'dry', 'damp', 'cold', 'soft'], ['day', 'night', 'sun', 'noon', 'week'], ['open', 'shut', 'wide', 'door', 'push'], ['loud', 'quiet', 'noisy', 'big', 'long'], ['empty', 'full', 'hollow', 'clean', 'light']]); return { q: `What is the opposite of "${w}"?`, a, wrong: x, why: `If it is not ${w}, it could be ${a}.` }; },
    () => { const [a, ...x] = deal('ls', [['said', 'sed', 'sayd', 'siad'], ['they', 'thay', 'thai', 'thye'], ['was', 'woz', 'wos', 'waz'], ['come', 'cum', 'kome', 'comm'], ['some', 'sum', 'somm', 'sume'], ['friend', 'frend', 'freind', 'frind'], ['school', 'skool', 'scool', 'shcool'], ['because', 'becos', 'becuse', 'becaus'], ['house', 'howse', 'hous', 'huose'], ['little', 'littel', 'litle', 'lital'], ['people', 'peeple', 'peple', 'poeple'], ['could', 'cud', 'coud', 'culd']]); return { q: 'Which word is spelled correctly?', a, wrong: a === 'some' ? ['somm', 'sume', 'soem'] : x, why: `Remember it: ${a.split('').join('-')}.` }; },
    () => { const [s, a, ...x] = deal('lg', [['The bird can ___.', 'fly', 'cup', 'blue', 'desk'], ['I ___ my teeth at bedtime.', 'brush', 'eat', 'throw', 'read'], ['The ___ is shining in the sky.', 'sun', 'shoe', 'fish', 'chair'], ['We ___ to the park yesterday.', 'went', 'go', 'going', 'goes'], ['She has two ___.', 'cats', 'cat', 'cates', "cat's"], ['The grass is ___.', 'green', 'grin', 'run', 'greet'], ['A sentence starts with a capital ___.', 'letter', 'number', 'dot', 'ladder'], ['Fish live in ___.', 'water', 'trees', 'books', 'shoes']]); return { q: s, a, wrong: x, why: s.replace('___', a) }; },
    () => { const [a, ...x] = deal('lp', [['Where is my hat?', 'Where is my hat.', 'where is my hat?', 'Where is my hat,'], ['I like jam.', 'i like jam.', 'I like jam', 'i like Jam'], ['We saw Tom.', 'We saw tom.', 'we saw Tom.', 'we saw tom'], ['Can you fly?', 'Can you fly.', 'can you fly?', 'can you fly']]); return { q: 'Which one is written correctly?', a, wrong: x, why: 'Check for a capital letter at the start and the right mark at the end.' }; },
  ],
  world: [() => fromBank(deal('lw', rowsOf(`
What does a caterpillar turn into?|a butterfly|a bird;a frog;a worm|It makes a chrysalis first, then comes out with wings.
What do plants need to grow?|water and light|milk;toys;sweets|Their leaves use light to make food.
Which animal has a shell?|a snail|a cat;a robin;a horse|A snail carries its shell on its back.
Which season comes after winter?|spring|summer;autumn;Christmas|Winter, spring, summer, autumn.
What do bees make?|honey|jam;milk;butter|Bees make honey from the nectar in flowers.
What grows from an acorn?|an oak tree|a rose;a carrot;a daisy|Every big oak was once a little acorn.
Which animal sleeps in the day and flies at night?|an owl|a hen;a duck;a cow|Animals that are awake at night are nocturnal.
What does a tadpole turn into?|a frog|a fish;a snake;a newt with wings|Tadpoles grow legs and lose their tails.
What is frozen water called?|ice|steam;sand;glass|Water turns to ice when it gets very cold.
Which part of a plant is under the ground?|the roots|the petals;the leaves;the fruit|Roots drink up water from the soil.
How many legs does a spider have?|8|4;6;10|Spiders have 8 legs. Insects have 6.
Which colour do you get from blue and yellow?|green|purple;orange;pink|Try it with paint!
What do we call a baby cat?|a kitten|a puppy;a calf;a chick|Puppies are baby dogs.
Where does the sun go down?|in the west|in the east;in the north;under the sea|It comes up in the east and goes down in the west.
Which of these can a magnet pick up?|a paper clip|a leaf;a cup;a sock|Paper clips are made of steel.`)))],
};
// Spelling with a gap: the sentence says which word is wanted.
SKILLS.spell.make = lv => {
  const { word, clue } = deal('sp' + (lv > 1), Object.values(WORDS).filter(w => lv > 1 || w.tier === 1)), v = 'aeiou'; let at = -1;
  for (const i of shuffle([...Array(word.length - 2).keys()].map(i => i + 1))) if (v.includes(word[i]) || v.includes(word[i + 1])) { at = i; break; }
  if (at < 0) at = 1; const a = word.slice(at, at + 2), swap = a[1] + a[0], alt = [];
  for (const x of shuffle(['a', 'e', 'i', 'o', 'u'])) { alt.push(v.includes(a[0]) ? x + a[1] : a[0] + x); if (v.includes(a[0]) && v.includes(a[1])) alt.push(a[0] + x); }
  const wrong = [...new Set([swap, ...alt])].filter(x => x !== a).slice(0, 3);
  return { q: `${clue.replace('_', '_____')}\nFill the gap: ${word.slice(0, at)} _ _ ${word.slice(at + 2)}`, a, wrong: shuffle(wrong), why: `The word is ${word}. Spell it out: ${word.split('').join('-')}.`, say: `${clue.replace('_', word)} Which two letters are missing from ${word}?` };
};
const TOPIC = { maths: 'Number magic', english: 'Word magic', world: 'Wonder magic' }; let lastKey = '';
return { TOPIC, WORDS, deal, rowsOf, make(area, lv, short) {
  if (lv < 1) return { topic: TOPIC[area], ...pickOne(LITTLE[area])() };
  const l = Math.min(3, lv); let ks = Object.keys(SKILLS).filter(k => SKILLS[k].area === area && (!short || area !== 'maths' || SKILLS[k].short)); if (ks.length > 1) ks = ks.filter(k => k !== lastKey); const k = lastKey = pickOne(ks);
  return { topic: SKILLS[k].name, ...SKILLS[k].make(l) };
} };

})();
