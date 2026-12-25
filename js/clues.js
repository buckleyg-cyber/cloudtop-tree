'use strict';
// Clues for the golden acorns, in the same order as Z.acorns in each land. Pick one to look for and the top bar says how warm you are.
const CLUES = {
  tree: ['Behind the toadstool house with the pink roof, on the far side of the Tree.', 'In the grass behind the house with the blue roof, on the far side of the Tree.', 'Walk right past the house with the red roof and keep going into the wood.', 'High in the air above the big blue bouncy toadstool. Boing!',
    'Climb a third of the way up the Tree. It is floating just off the outside of the path.', 'Climb a bit more than halfway up the Tree. It is floating just off the outside of the path.', 'Climb most of the way up the Tree. It is floating just off the outside of the path.', 'Go to the very top of the Tree, then fly straight up. It is near the ladder.',
    'By the yellow toadstool house at the Windy Mill.', 'In the grass by the green toadstool house at Mirror Lake.', 'Above the tallest toadstool steps in Toadstool Town. Hop up them one by one.', 'In the grass, just behind the Whispering Stones.', 'Inside the wooden lookout tower on Lookout Hill. Use the toadstool steps.', 'In the grass near the scarecrow in the Pumpkin Patch.'],
  sugar: ['Floating high over the giant cupcake with pink icing. Find a jelly to bounce on.', 'Out on the right side of Sugarplum Hills, a good way past the path.', 'Out on the left side of Sugarplum Hills, near the lollipops.', 'Right at the back, behind the spot where the big Muddle was.',
    'Behind the end house of Gingerbread Row.', 'By the cupcake with yellow icing, near the Chocolate Lake.', 'Behind the big wheel at the Lollipop Fair.', 'Bounce to the very top of Marshmallow Mountain, then fly up.'],
  snow: ['Above the roof of the round house near the door back to the Tree.', 'On the left, before the frozen pond, in the snow between the pine trees.', 'Cross the frozen pond, then go right. It is among the pine trees and crystals.', 'Cross the frozen pond. It is above the roof of the house with the green door.',
    'In the snow, just behind the igloos in Igloo Village.', 'Behind the round house beside the Penguin Rink.', 'In the snow behind the Ice Palace, on the right.', 'In the snow, just past Rainbow Light Peak.'],
  isles: ['High in the sky above one of the ring race islands. Fly up from the grass.', 'Right on the outside edge of a small island, across the middle and out to the left.', 'In the air, high above the very middle of the biggest island.', 'By a tall flower on the far island, past the middle one.',
    'Floating just off the edge of Kite Island. Save some flutter to get back!', 'Floating just off the edge of Rainbow Island, behind the rainbow.', 'On the deck of the ship at Cloud Harbour.'],
  moon: ['Out on the left side of the garden, among the glowing toadstools.', 'Near the door back to the Tree, off to the right of the path.', 'Hovering above the round pool near the middle of the garden.', 'Right at the back of the garden, among the dark trees.',
    'By the edge of the water at the Star Pool.', 'In the middle of the circle of crystals at the Crystal Grove.', 'Behind the Owl Observatory, on the right.', 'Past the lanterns in Firefly Hollow.'],
  bay: ['At the very top of the Lighthouse, next to the lamp.', 'On the sand near the red bucket, by the Great Sandcastle.', 'Near the giant pink shell at Mermaid Lagoon.', 'On the deck of the Driftwood Ship.', 'On the sand behind the stalls at Crab Market.'],
  giant: ["In the grass right beside Humphrey's enormous boots, on his lawn.", 'Above the lid of the giant Teapot House. Find something bouncy.', 'In the grass by the heel of the Enormous Boot.', 'Climb the Beanpole, right to the tip top. Go leaf by leaf.', 'Behind the giant carrots in the Cabbage Patch.', 'Above the cherry on the giant cake at the Picnic Blanket.'],
  dino: ['In the grass, just past the Great Nest.', 'Above the hot, glowing middle of Grumble Volcano. Climb the ledges.', 'By the dinosaur bones at the Fossil Dig.', 'Above a tall pointy boulder at Swoop Rocks.', "In the grass by the side of Rex's Cave."],
  clock: ['At the top of the Great Clock Tower, under the blue roof.', 'On the ground beside the Toy Factory.', 'On the platform at Tickety Station, in the middle of the train track.', 'Behind the turning flowers in the Cog Garden.', 'On top of the giant Music Box, next to the dancer.'],
  reef: ['In the big pink shell at the front of the Pearl Palace.', 'In among the tall weeds of the Seaweed Garden.', 'On the deck of the Sunken Galleon.', 'On the sea bed, just past Turtle Crossing.', 'Beside the dance floor at the Jellyfish Ballroom.'],
  dragon: ['Right in front of the big middle tower of Ember Castle.', 'On the ground beside the Egg Cave.', 'On the ground at the back of the Flying School.', 'On the ground behind the Forge.', 'Next to the flame at the top of Spark Peak.'],
};
const acornsIn = z => CLUES[z].filter((_, i) => SV.acorns.includes(z + i)).length;
let hunt = null; // { z, i, show }
function huntGoal() { // while you are looking for an acorn
  if (hunt && (SV.acorns.includes(hunt.z + hunt.i) || Z && Z.id !== hunt.z && !Z.room)) hunt = null;
  if (!hunt || Z.id !== hunt.z) return null;
  const a = Z.acorns[hunt.i], x = a[0], y = a[1] - .9, z = a[2], d = Math.hypot(x - me.p.x, z - me.p.z), up = y - me.p.y;
  return { text: `${CLUES[hunt.z][hunt.i]} ${d < 7 && up > 2.2 ? 'Boiling hot! Look up!' : d < 7 && up < -2.2 ? 'Boiling hot! Look down!' : warm({ x, z })}`, at: hunt.show ? { x, y, z } : null };
}
async function acornPage() { let z = Z.room ? 'tree' : Z.id; while (true) {
  const here = z === Z.id, L = CLUES[z], w = WIDE[z], base = L.length - w.places.length, n = acornsIn(z);
  const row = (c, i) => { const got = SV.acorns.includes(z + i), on = here && hunt?.i === i, p = w.places[i - base], lost = p && !SV.places.includes(p.id);
    return `<div class="item ${got ? 'gotit' : ''}"><div><h3>${got ? '✓ Found' : `Acorn ${i + 1}`}</h3><p>${esc(c)}${!got && lost ? ' <span class="dim">You have not been there yet. Look for a ? on your map.</span>' : ''}</p></div>${got || !here ? '' : on ? `<div class="two"><button class="btn go" data-v="show">${hunt.show ? 'Hide the arrow' : 'Show me the way'}</button><button class="btn" data-v="stop">Stop looking</button></div>` : `<button class="btn go" data-v="${i}">Find</button>`}</div>`; };
  const order = L.map((c, i) => [c, i]).sort((a, b) => SV.acorns.includes(z + a[1]) - SV.acorns.includes(z + b[1]));
  const p = panel(`<div class="top"><h2>Golden acorns</h2><button class="btn go" data-v="x">Back</button></div><p>${n === L.length ? `You have found all ${n} in ${esc(theName(ZI[z].name))}!` : `${esc(ZI[z].name)}: ${n} of ${L.length} found. ${here ? 'Choose one to look for, and I will tell you if you are warm or cold. A golden light shines over an acorn when you are near.' : 'Go to this land to look for them.'}`}</p>${order.map(o => row(...o)).join('')}<h3>Clues for other lands</h3><div class="opts">${LANDS.map(q => `<button class="btn" data-v="z-${q}" aria-pressed="${q === z}">${esc(WIDE[q].short)} ${acornsIn(q)}/${CLUES[q].length}</button>`).join('')}</div>`, 'wide'), v = await click(p, '[data-v]');
  if (v === 'x') return false; if (v.startsWith('z-')) { z = v.slice(2); continue; } if (v === 'stop') { hunt = null; hud(); continue; }
  if (v === 'show') hunt.show = !hunt.show; else hunt = { z, i: +v, show: false }; if (SV.read) speak(CLUES[z][hunt.i]); hud(); return true;
} }
