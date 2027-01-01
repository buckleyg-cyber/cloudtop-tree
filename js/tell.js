// Telling the story: a map of every chapter, chapters to play again, and lines that are spoken while you walk.

// ---------- lines as you walk ----------
const TELL = {
  // a line or two for each step of each story. They are said after a short walk, without stopping you.
  Q: [
    ['The grass is very tall down here. Or you are very small.', 'Somebody is whistling, a long way up in the branches.'], ['Dewdrops taste of Monday mornings.', 'Your wings keep twitching. They want to have a go.'], ['The dewdrops hum in your pocket.'], ['Every step on the trunk has been swept. Somebody cares about this tree.', 'You can smell buns.'],
    ['PAL|I have never been in a bakery. I have been NEAR one.', 'PAL|Can you hear that crashing? I think that is the crashing of sugar.'], ['PAL|Do not look down. Or do. It is quite pretty.', 'PAL|The lands change at the top, you know. They drift in like ships.'],
    ['PAL|The ground is a bit sticky. Try not to stand still.', 'PAL|I am not licking anything. I am only thinking about it.'], ['PAL|Jellies are the best way to travel.', 'PAL|Boing. Sorry. I just like saying it.'], ['PAL|These stars are still warm.'], ['PAL|That Muddle looks worried, not wicked.'],
    ['PAL|My wings are cold. Are your wings cold?', 'PAL|Listen. Snow makes everything whisper.'], ['PAL|Read each tile out loud. Then put one foot on it.'], ['PAL|It has got its own scarf in a knot. Poor thing.'],
    ['PAL|Nothing underneath us but sky. I am choosing to find that exciting.', 'PAL|That cloud looks like a teapot.'], ['PAL|Aim for the middle of the rings. Or near the middle. Or near the ring.'], ['PAL|One more Muddle. We are getting good at this.'],
    ['PAL|It is always night-time here. I wonder when they have breakfast.', 'PAL|Three blossoms found. Only one left.'], ['PAL|Glow-worms are shy. Pretend you are not looking.'], ['PAL|Listen first. Then ring.'], ['PAL|He looks small, sitting there by himself.'], ['PAL|We did it. Well, nearly. Plant them carefully.'],
  ],
  G: [['Grizzle is waving at you. He is trying to make it look like he is not.'], ['Grizzle the Goblin|I have written "CLUES" at the top of the page. That is the hard part done.', 'Grizzle the Goblin|Detectives walk like this. Slowly. With one eyebrow.'], ['Grizzle has sharpened his half a pencil. It is now a third of a pencil.'], ['Grizzle the Goblin|I know this garden. I hid here for three days once. I did not enjoy it.'], ['She is so tired that her ears have gone floppy.'], ['You can hear Echo, far off, practising being brave.'], ['All over the Tree, people are tuning up. It sounds dreadful. It sounds wonderful.']],
  S: [
    ['Listen. No birds.', 'Even the bees have stopped.'], ['Button|Mushrooms notice things. We are very low down.', 'Button|It is the small houses I mind most. Somebody swept that step yesterday.'], ['Button|They go this way. No running. Well, a bit of running.', 'Button|My boots? They are just boots.'], ['Button|I do not like that cloud.', 'Button|That stone is older than the Tree. It says so. It is rather proud.'], ['Button|Shh.'], ['Button|Faster!', 'Button|Hold on, Bristle!'],
    ['The path feels longer without anybody shouting "Mind the parcels!"'], ['Button|Everything here ticks. It is like being inside a watch.', 'Button|I keep thinking about all those carrots.'], ['Button|Stay back. Further. That will do.'], ['Button|A cellar. I do not love a cellar.'], ['Button|Little lights. Hold on, little lights!'], ['One of the street lamps goes out. Then another.'],
    ['These prints are very small, and very close together. Somebody was hurrying.'], ['There is a hat, low down, behind the toadstools. It is not quite hidden.'], ['Button|Fernwhistle has ferns as tall as houses, and a train made of hedgehogs. I miss the train.', 'KIND'], ['Button|The book says stir it one way only. It does not say which way.'],
    ['Button|Look at the lights, not at your feet.'], ['Button|I know those coats. He used to hang them by the gate.'], ['Button|It never had a riddle on it before. He must have been so lonely.'], ['Button|He RAN. From US!'], ['There is a hiccup, somewhere under all those coats.'],
  ],
  W: { tree: ['PAL|I counted the lamps once. I got to ninety, and then one of them was a moth.', 'PAL|If you sit very still, the Tree creaks. I think it is snoring.'], sugar: ['PAL|One of those lollipops has a bite out of it. It was not me.', 'PAL|It rained lemonade here on Tuesday.'], snow: ['PAL|Breathe out. Look! You are a dragon.', 'PAL|Somebody has built a snow hedgehog. It is quite a good one.'], isles: ['PAL|If we fall off, we fall UP for a bit first. That is how it works here. I think.', 'PAL|Every butterfly has somewhere to be.'], moon: ['PAL|The moon is a bit closer tonight. Do not point at it. It gets shy.', 'PAL|Night flowers smell better. They have to. Nobody can see them.'], bay: ['PAL|I can hold my breath for ages. Watch. ... That was not ages.', 'PAL|A crab just waved. Or he was being cross. It is hard to tell with crabs.'], giant: ['PAL|That is a teaspoon. THAT is a TEASPOON.', 'PAL|Everything is bigger here. Except us.'], dino: ['PAL|That was not thunder. That was a tummy.', 'PAL|The big ones are the gentle ones. It is the little ones you have to watch.'], clock: ['PAL|Tick. ... Tock. ... It gets into your feet.', 'PAL|It is always nearly teatime here.'], reef: ['PAL|Talking underwater feels silly. Blub.', 'PAL|The coral is alive, you know. All of it. Say hello.'], dragon: ['PAL|Warm stones. Lovely on the toes.', 'PAL|That one is asleep. Let us keep it that way.'] },
  // choices that you made, remembered later
  KIND: () => [['Button|You said it was not a fault, being kind. I have thought about that a lot.'], ['Button|You said you were still my friend. I wrote it down, in case I forgot.'], ['Button|You gave me my hat back. Nobody ever gives me my hat back.']][SV.sc?.kind ?? 1][0],
  el: (() => { const d = document.createElement('div'); d.id = 'tell'; d.hidden = true; d.setAttribute('role', 'status'); document.body.append(d); return d; })(), left: 0, walk: 0, key: '', n: 0, land: 0,
  at() { // which step are we on, and what can be said there?
    if (Z.room || hs || race || cart || party > 0) return null; if (op && !op.won && ['sneak', 'tail', 'rescue', 'chase', 'photo'].includes(op.kind)) return null; if (SV.q < QUEST.length) return ['q' + SV.q, TELL.Q[SV.q]]; if (SAGA.mid()) return ['s' + SV.sg, TELL.S[SV.sg]]; if (SV.g > 0 && SV.g < 7) return ['g' + SV.g, TELL.G[SV.g]]; return ['w' + Z.id, TELL.W[Z.id], 1];
  },
  say(t) { const [a, b] = t === 'KIND' ? TELL.KIND().split('|') : t.includes('|') ? t.split('|') : ['', t], who = a === 'PAL' ? SV.pal?.name || '' : a; TELL.el.innerHTML = `${who ? `<b>${esc(who)}</b> ` : ''}${esc(b)}`; TELL.el.hidden = false; TELL.left = 3.2 + b.length * .055; TELL.zn = Z.n; if (SV.read) speak(b); },
  tick(dt) {
    if (TELL.left > 0) { TELL.left -= dt; if (TELL.left <= 0 || TELL.zn !== Z.n || busy || slide || !$('title').hidden) { TELL.left = 0; TELL.el.hidden = true; } return; } if (busy || !playing || slide || !$('banner').hidden) return; const s = TELL.at(); if (!s || !s[1]) return;
    if (s[0] !== TELL.key) { TELL.key = s[0]; TELL.walk = s[2] ? -60 : 0; TELL.n = 0; } TELL.walk += me.sp * dt; if (TELL.walk < (TELL.n ? 70 : 22) || TELL.n >= s[1].length || SV.told.includes(s[0] + TELL.n)) { if (SV.told.includes(s[0] + TELL.n)) TELL.n++; return; }
    TELL.say(s[1][TELL.n]); SV.told = [...SV.told, s[0] + TELL.n].slice(-90); TELL.n++; TELL.walk = 0;
  },
};
{ const s0 = sagaTick; sagaTick = dt => { s0(dt); TELL.tick(dt); }; }

// ---------- the story map ----------
const BOOKS = [
  { t: 'Four Stolen Wishes', at: () => SV.q, end: 21, ch: [
    [0, 'Through the Hedge', 'You found a gap in the hedge, a giant tree, and a pair of wings. Bristle the hedgehog showed you how to use them. Then you freed a fairy from a web, and untangled a sugary Muddle in the bakery.'],
    [6, 'Sugarplum Hills', 'You bounced on jellies to catch six sugar stars for Truffle the rabbit. The great Sugar Muddle was guarding the first wish-blossom.'],
    [10, 'Snowglobe Land', 'You crossed the frozen pond by stepping on the right tiles, and untangled the Frosty Muddle. That made two blossoms.'],
    [13, 'The Butterfly Isles', 'The captain sent you flying through eight rings in the sky. The third blossom was on the far island, all wrapped up in a Muddle.'],
    [16, 'The Moonpetal Garden', 'You found five hiding glow-worms and played the moon bells. Then you met the thief. It was Grizzle the goblin, and he only wanted to be asked to the party.'],
    [20, 'The Party', 'You planted all four wish-blossoms, and the Tree lit up from top to bottom. Grizzle came to the party. He had two of everything.']] },
  { t: 'The Missing Music', at: () => SV.g || 0, open: () => SV.q >= 21, end: 7, ch: [
    [0, 'Grizzle, Detective', 'The bell, the horn, the drum and the whistle all vanished, and everybody looked at Grizzle. You believed him. The two of you found four clues, and worked out that the thief was a bat.'],
    [3, 'A Very Small Voice', 'You followed Echo, a little bat who had lost her family in a storm. She only wanted to make a noise loud enough for them to hear.'],
    [5, 'The Big Noise', 'You gave everything back, and asked for help. The whole Tree played together, as loudly as it could. Echo\'s family heard.']] },
  { t: 'The Land That Went Missing', saga: 1, at: () => SV.re ? SV.re.sg : SV.sg || 0, open: () => SV.q >= 21, get end() { return SEND; }, more: 10, ch: [
    [0, 'The Quiet Morning', 'The animals vanished, and so did a land called Fernwhistle. The Shush came out of the dark and took Bristle. A letter told you to stay at home. You did not.'],
    [6, 'The Letter with No Mistakes', 'A hidden word took you to Clockwork Town, where you followed a dark coat to a cellar full of little beds. The Shush rose up, hiccuped, and lost a slipper. Button had sewn it herself.'],
    [12, "Button's Secret", 'Button told you the truth. You crossed the broken bridge and found Humphrey, a small mole on tall stilts, who only wanted somebody to come to his party. Now he is holding up Fernwhistle all by himself, and something under the Tree is laughing.']] },
];
const TALE = {
  now: T_ => T_.open && !T_.open() ? -1 : T_.at() >= T_.end ? T_.ch.length : T_.ch.filter(c => c[0] <= T_.at()).length - 1, // which chapter you are in. Past the last one means that it is all done.
  async page() { let sel = null; while (true) {
    const cur = BOOKS.findIndex(t => { const n = TALE.now(t); return n >= 0 && n < t.ch.length; }); if (!sel) sel = cur < 0 ? [2, BOOKS[2].ch.length - 1] : [cur, TALE.now(BOOKS[cur])];
    const [a, b] = sel, T_ = BOOKS[a], n = TALE.now(T_), c = T_.ch[b], done = b < n, here = b === n, g = here && SV.q >= 0 && !SV.re ? storyStep() : null, say_ = done ? c[2] : here ? `You are here.${g ? ` ${typeof g[1] === 'function' ? '' : g[1] + '.'}` : ''}` : '';
    const p = panel(`<div class="top"><h2>The story so far</h2><button class="btn go" data-v="x">Close</button></div>${SV.re ? '<div class="item"><p>You are playing an old chapter again. Your place in the real story is safe.</p><button class="btn go" data-v="stop">Go back to my place</button></div>' : ''}${BOOKS.map((t, i) => { const k = TALE.now(t), L = t.ch.map((x, j) => `<button class="node ${j < k ? 'done' : j === k ? 'here' : ''} ${i === a && j === b ? 'sel' : ''}" data-v="${i}.${j}" ${j > k ? 'disabled' : ''}><i>${j < k ? '<svg viewBox="0 0 24 24"><path d="M9 18l-6-6 2.200-2.200L9 13.600 18.800 4 21 6.200z"/></svg>' : j + 1}</i><small>${j > k ? '?' : esc(x[1])}</small></button>`); for (let j = t.ch.length; j < (t.more || 0); j++) L.push(`<span class="node"><i>${j + 1}</i><small>?</small></span>`); return `<h3>${t.t}</h3><div class="road">${L.join('')}</div>`; }).join('')}<div class="item tale"><div><h3>${esc(c[1])}</h3><p>${esc(say_)}</p></div>${done && T_.saga && !SV.re ? '<button class="btn go" data-v="play">Play it again</button>' : ''}</div>`, 'wide');
    if (SV.read && done) speak(c[2]); p.querySelector('.sel')?.scrollIntoView({ block: 'nearest' }); const v = await click(p, '[data-v]'); hush(); if (v === 'x') return false; if (v === 'stop') { TALE.stop(); return true; } if (v === 'play') { TALE.again(b); return true; } sel = v.split('.').map(Number);
  } },
  again(i) { opEnd(); SV.re = { sg: SV.sg, sp: SV.sp, sc: { ...SV.sc }, to: CHAP[i + 1]?.from ?? SEND }; SV.sg = CHAP[i].from; SV.sp = []; if (!i) SV.sc = {}; SV.told = SV.told.filter(k => k[0] !== 's'); prefer = 'story'; mateP.copy(me.p); save(); refresh(); hud(); toast(`Playing "${CHAP[i].t}" again. Follow the arrow.`, 4500); },
  stop() { const r = SV.re; if (!r) return; opEnd(); SV.re = null; SV.sg = r.sg; SV.sp = r.sp || []; SV.sc = r.sc || {}; mateP.copy(me.p); save(); refresh(); hud(); },
  over() { if (!SV.re) return false; TALE.stop(); toast('That was a good one. You are back at your place in the story.', 4500); return true; }, // at the end of a chapter that was being played again
};
storySoFar = () => withPanel(TALE.page);
sagaBar = () => { const i = BOOKS.findIndex(t => { const n = TALE.now(t); return n >= 0 && n < t.ch.length; }), T_ = BOOKS[i < 0 ? 2 : i], n = TALE.now(T_); return `<div class="item"><div><h3>${SV.re ? 'Playing an old chapter' : T_.t}</h3><p>${n >= T_.ch.length ? 'Finished so far. More chapters to come.' : `Chapter ${n + 1}: ${T_.ch[n][1]}`}</p></div><button class="btn go" data-v="tale">Story map</button></div>`; };
