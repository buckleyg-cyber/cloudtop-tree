// Newer kinds of quest (hide and seek, runaways, ring courses, deliveries), each land's last big quest, pets, and the Pigeon Post.
const petLands = LANDS.filter(z => WIDE[z].finale), MOREPETS = {}, petDef = z => WIDE[z]?.finale || MOREPETS[z], isPet = z => typeof z === 'string' && !!z && (petLands.includes(z) || Object.hasOwn(MOREPETS, z)), petModel = (z, w) => { const g = petDress(makeCritter(petDef(z).pet), w); g.scale.setScalar(.42); return g; };
const first = p => p.n.split(',')[0], theName = s => s.replace(/^The /, 'the '), findPlace = id => { for (const z of LANDS) { const p = WIDE[z].places.find(p => p.id === id); if (p) return { z, p }; } };
const tale = z => { const W = WIDE[z]; return !W.finale ? 0 : SV.tales.includes(z) ? 2 : W.places.every(p => favOf(p).s === 2) ? 1 : 0; }; // 0 not ready, 1 ready, 2 done
const NEWQ = {
  seek: { n: 4, go: p => `Four ${p.task[2]} are hiding near here. Look in the bushes!`, busy: p => `You have found ${favOf(p).got.length} of the four.` },
  chase: { n: 3, go: p => `Catch three ${p.task[2]}! Wait until they stop for a rest.`, busy: p => `You have caught ${favOf(p).got.length} of the three.` },
  rings: { n: 8, go: () => 'Fly through all eight rings. Start with the glowing one!', busy: p => `You have flown ${p.ringN || 0} of the eight.` },
  post: { n: 1, go: p => `Take the ${p.task[2]} to ${first(findPlace(p.task[1]).p)}. Follow the arrow.`, busy: () => '' },
};
let qMove = [], qRings = null, qSeek = 0, qText = 0, petM = null, petZ = '', petT = 0;
function questReset() { for (const m of qMove) bin(m.m); if (qRings) bin(qRings.g); qMove = []; qRings = null; }
function questSpots(p, hy, Z) {
  const k = p.task[0], at_ = (a, d) => { let x, z; for (let i = 0; i < 40; i++) { x = p.x + Math.sin(a) * d; z = p.z + Math.cos(a) * d; if (!Z.solids.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 1.8) && hy(x, z) > -.4) break; a += .21; } return [x, hy(x, z), z]; };
  if (k === 'seek') p.hides = [.6, 2.1, 3.9, 5.3].map((a, i) => at_(a, [17, 21, 24, 19][i]));
  if (k === 'chase') p.hides = [.9, 2.7, 4.9].map(a => at_(a, 12));
  if (k === 'rings') p.course = Array.from({ length: 8 }, (_, i) => { const a = .2 + i * .785, d = 13.5 + i % 2 * 2, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; return [x, hy(x, z) + 2.6 + [0, 1, 2.2, 1.2, .6, 1.8, 2.8, 1.2][i], z, a]; });
}
function questRefresh(p, f, W) {
  const k = p.task[0], s = Z.spots['w-' + p.id], F = W.finale; p.boss = null;
  if (F && F.at === p.id && tale(Z.id) === 1) { const x = p.x + F.off[0], z = p.z + F.off[1], m = makeMuddle(Z.id, 1); m.position.set(x, Z.top(x, z), z); Z.g.add(m); foes.push({ m }); p.boss = m; }
  if (f.s !== 1) return;
  if (k === 'seek') { qSeek = clock; p.hides.forEach((h, i) => { if (f.got.includes(i)) return; const c = makeCritter(p.task[1]), g = grp(...h); c.scale.setScalar(.5); c.rotation.y = Math.atan2(p.x - h[0], p.z - h[2]); c.position.z = -.3; g.add(c, merge([P('ico', '#4f9a5a', .75, .5, .7, 1.7, 1.2, 1.3), P('ico', '#68b46a', -.8, .45, .5, 1.6, 1.1, 1.3), P('ico', '#4f9a5a', 0, .35, 1, 1.2, .8, 1)], flat)); Z.g.add(g); qMove.push({ p, i, m: g, c, x: h[0], z: h[2], hide: 1 }); }); }
  if (k === 'chase') p.hides.forEach((h, i) => { if (f.got.includes(i)) return; const c = makeCritter(p.task[1]); c.scale.setScalar(.6); c.position.set(...h); Z.g.add(c); qMove.push({ p, i, m: c, c, x: h[0], z: h[2], puff: 0, run: 0, a: i * 2 }); });
  if (k === 'rings') { const g = grp(); p.ringN ||= 0; const l = p.course.map(([x, y, z, a]) => { const m = merge([P(new T.TorusGeometry(2.1, .2, 8, 28), p.task[1], 0, 0, 0)], glowMat.clone(), false); m.material.transparent = true; m.position.set(x, y, z); m.rotation.y = a + PI / 2; g.add(m); return m; }); Z.g.add(g); qRings = { p, g, l }; }
}
function questGot(p, i, word) { const f = favOf(p), n = NEWQ[p.task[0]].n; if (!f.got.includes(i)) f.got.push(i); save(); sfx.win(); hud(); toast(f.got.length >= n ? `That is all of them! Go back and tell ${first(p)}.` : `${word} ${f.got.length} of ${n} ${p.task[2]}.`, 3600); }
async function questPeep(m) {
  const { p, i } = m, f = favOf(p); if (f.got.includes(i)) return; const a = p.task[3][i]; await talk('', 'Found me! But I will only come out if you can answer my riddle.', ['Go on, then']);
  if (!await quiz('A riddle from the bushes', [a])) return says('', 'Hee hee! Not quite. I am staying here. Ask me for another one!');
  questGot(p, i, 'Found!'); burst(m.x, me.p.y + 1, m.z, '#ffe066', 26, 5); Z.g.remove(m.m); qMove = qMove.filter(o => o !== m); qSeek = clock;
}
function questActions(L) {
  for (const m of qMove) if (m.hide) L.push({ x: m.x, z: m.z, y: Z.top(m.x, m.z), r: 3.2, label: 'Peep in the bush', run: () => questPeep(m) });
  if (Z?.id === 'tree' && !Z.room && Z.spots.post) L.push({ ...Z.spots.post, r: 3, label: 'Talk', run: postOffice });
}
function questTick(dt) {
  petTick(dt); if (!playing || !Z || Z.room || slide) return;
  if (!busy && (qText -= dt) < 0) { qText = .3; if (hunt || qMove.some(m => m.hide)) { const g = goal(); if (g && g.text !== $('goalText').textContent) hud(); } }
  for (const m of qMove) {
    const d = Math.hypot(m.x - me.p.x, m.z - me.p.z); m.m.visible = d < 90; if (d > 90) continue; if (m.hide) { animCritter(m.c, dt, d < 6); continue; } let go = false;
    if (!busy) {
      m.run -= dt; if (m.run < -1.7 && d < 9) m.run = SV.level ? 2.6 : 1.8; go = m.run > 0 && d < 15;
      if (go) { const away = Math.atan2(m.x - me.p.x, m.z - me.p.z), home = Math.hypot(m.x - m.p.x, m.z - m.p.z) > 19, to = home ? Math.atan2(m.p.x - m.x, m.p.z - m.z) + .7 : away + Math.sin(clock * 2 + m.i) * .6; m.a = turn(m.a, to, Math.min(1, dt * 6)); const v = SV.level ? 7 : 5.4, x = m.x + Math.sin(m.a) * v * dt, z = m.z + Math.cos(m.a) * v * dt; if (Z.solids.some(s => s.top > m.m.position.y + .5 && Math.hypot(s.x - x, s.z - z) < s.r + .5) || Z.h(x, z) < -.4) m.a += 2.2; else { m.x = x; m.z = z; } }
      if (d < 1.7 && Math.abs(me.p.y - m.m.position.y) < 2.2) { qMove = qMove.filter(o => o !== m); Z.g.remove(m.m); burst(m.x, me.p.y + 1, m.z, '#ffe066', 26, 5); questGot(m.p, m.i, 'Caught!'); continue; }
    }
    m.m.position.set(m.x, Z.h(m.x, m.z), m.z); m.m.rotation.y = m.a; animCritter(m.c, dt, go); if (!go && m.run < 0 && m.run > -1.7 && Math.random() < dt * 5) burst(m.x, m.m.position.y + 1.6, m.z, '#ffffff', 2, 1);
  }
  if (qRings) { const { p, l } = qRings; l.forEach((m, i) => { const on = i === p.ringN; m.visible = i >= p.ringN; m.material.opacity = on ? 1 : .35; m.scale.setScalar(on ? 1.1 + Math.sin(clock * 6) * .08 : 1); }); const r = p.course[p.ringN]; if (r && !busy && Math.hypot(r[0] - me.p.x, r[1] - me.p.y - 1.1, r[2] - me.p.z) < 2.6) { burst(r[0], r[1], r[2], '#ffe066', 30, 6); tone(520 + p.ringN * 70, .4, .12); p.ringN++; wings = wingMax(); if (p.ringN >= 8) { SV.fav[p.id].got = [1]; save(); sfx.win(); toast(`Every ring! Go back and tell ${first(p)}.`, 4000); } hud(); } }
}
const warm = m => { const d = Math.hypot(m.x - me.p.x, m.z - me.p.z); return d < 6 ? 'Boiling hot!' : d < 11 ? 'Getting hot!' : d < 17 ? 'Warm' : d < 27 ? 'Chilly' : 'Freezing cold'; };
const wayOut = z => Z.id === 'tree' ? { text: `Climb the ladder at the top to ${theName(ZI[z].name)}`, at: Z.spots.ladder } : { text: z === 'tree' ? 'Go back to the Tree' : `Go back to the Tree, then on to ${theName(ZI[z].name)}`, at: Z.spots.exit };
function questGoal(W) {
  if (!SV.job || findPlace(SV.job.to).z !== Z.id) for (const p of W.places) {
    const f = favOf(p), k = p.task[0]; if (f.s !== 1 || !NEWQ[k]) continue; const s = Z.spots['w-' + p.id], done = k === 'rings' ? f.got.length : f.got.length >= NEWQ[k].n; if (done) return { text: k === 'post' ? `Go back and tell ${first(p)}` : `Go back and tell ${first(p)}`, at: s };
    if (k === 'post') { const t = W.places.find(q => q.id === p.task[1]); return { text: `Take the ${p.task[2]} to ${first(t)}`, at: Z.spots['w-' + t.id] }; }
    if (k === 'rings') { const r = p.course[p.ringN || 0]; return { text: `Fly through the rings (${p.ringN || 0} of 8)`, at: { x: r[0], y: r[1] - 1.1, z: r[2] } }; }
    const m = closest(qMove.filter(m => m.p === p).map(m => ({ ...m, y: m.m.position.y }))); if (!m) continue; if (k === 'chase') return { text: `Catch the ${p.task[2]} (${f.got.length} of 3)`, at: m };
    return { text: `Find the ${p.task[2]} (${f.got.length} of 4). ${warm(m)}`, at: SV.level === 0 || clock - qSeek > 50 || Math.hypot(p.x - me.p.x, p.z - me.p.z) > 34 ? (Math.hypot(p.x - me.p.x, p.z - me.p.z) > 34 ? s : m) : null };
  }
  if (SV.job) { const { z, p } = findPlace(SV.job.to); return z === Z.id ? { text: `Deliver the letter to ${first(p)}`, at: Z.spots['w-' + p.id] } : wayOut(z); }
  return null;
}
async function questTalk(p, f) { // true when the talk was about one of the quests here
  const n = p.n, W = land(), F = W.finale;
  if (SV.job?.to === p.id) return deliver(p);
  const from = W.places.find(q => q.task[0] === 'post' && q.task[1] === p.id && favOf(q).s === 1 && !favOf(q).got.length); if (from) { favOf(from).got = [1]; save(); sfx.win(); burst(me.p.x, me.p.y + 1.5, me.p.z, '#ffe066', 26, 5); await says(n, ...from.task[3]); hud(); toast(`Delivered! Now go back and tell ${first(from)}.`, 4000); return true; }
  if (f.s === 1 && NEWQ[p.task[0]]) { if (f.got.length >= (p.task[0] === 'rings' ? 1 : NEWQ[p.task[0]].n)) await thank(p); else await says(n, ...[p.busy, NEWQ[p.task[0]].busy(p)].filter(Boolean)); return true; }
  if (F && F.at === p.id && tale(Z.id) === 1 && p.boss) {
    await says(n, ...F.hi); if (await talk(n, F.ask, ['I am ready', 'Not yet'])) return true; const m = p.boss; if (!await untangle({ name: F.name, big: 1, hp: 8, x: m.position.x, z: m.position.z, coins: 25, intro: [F.intro] }, m)) return true;
    SV.tales.push(Z.id); SV.pet = Z.id; save(); refresh(); hud(); sfx.win(); for (const c of FLOWERS) burst(me.p.x, me.p.y + 2, me.p.z, c, 24, 8); await says(n, ...F.bye); coins(40); toast(`${F.petName}, is your pet now! You can choose a pet under Quests and pets.`, 5200);
    if (petLands.every(z => SV.tales.includes(z)) && !SV.own.includes('lands')) { SV.own.push('lands'); SV.look.hat = 'lands'; rebuild(); save(); await says('', 'Far away, at the top of the Tree, a bell begins to ring. It rings once for every land you have helped.', 'Something light and golden settles on your head. It is the Crown of All the Lands, and nobody has worn it for a hundred years.\n\nIt fits PLAYER perfectly.'); }
    return true;
  }
  return false;
}
// ---------- pets ----------
const petP = V(0, 0, 0);
function petTick(dt) {
  const pz = SV.pet && SV.pet + '|' + petWear(SV.pet); if (petZ !== pz) { const same = petM && petZ.split('|')[0] === SV.pet; if (petM) { scene.remove(petM); petM.traverse(o => o.geometry?.dispose()); } petM = isPet(SV.pet) ? petModel(SV.pet, petWear(SV.pet)) : null; petZ = pz; if (petM) { scene.add(petM); if (!same) petP.set(me.p.x - 1, me.p.y, me.p.z); } }
  if (!petM) return; petM.visible = playing && !slide; const dx = me.p.x - petP.x, dz = me.p.z - petP.z, d = Math.hypot(dx, dz); if (d > 14 || Math.abs(me.p.y - petP.y) > 9) petP.set(me.p.x - Math.sin(me.yaw) * 1.6, me.p.y, me.p.z - Math.cos(me.yaw) * 1.6); const go = d > 2.1; if (go) { const v = Math.min(d - 2, Math.max(3, d * 2.6) * dt); petP.x += dx / d * v; petP.z += dz / d * v; petM.rotation.y = turn(petM.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 9)); }
  let y = Z.top(petP.x, petP.z, me.p.y + .5); if (me.air > .3 || y < me.p.y - 4) y = me.p.y - .2; petP.y += (y - petP.y) * Math.min(1, dt * 7); petM.position.copy(petP); animCritter(petM, dt, go);
}
// ---------- the Pigeon Post ----------
const LETTERS = ['It smells of strawberry jam.', 'It says "Do not bend" on the front. It is very bent.', 'Something inside it is humming.', 'There is a drawing of a snail on the back.', 'It has eleven stamps on it, all upside down.', 'It is covered in tiny muddy pawprints.', 'It is as light as a feather. It might be a feather.', 'The envelope giggles when you tickle it.', 'It has "Secret" written on it in enormous letters.', 'It is tied up with a bit of string and a hopeful bow.'];
const REPLIES = ['A letter! For me! It is from my cousin. She has learned to whistle.', 'It is an invitation to a snail race. It started last year, so there is still time.', 'Oh, it is a joke. "What do you call a fairy who will not wash? Stinkerbell." Ha!', 'It just says "Look up". ... Oh! There is another one. "Made you look."', 'My granny has sent me a pressed flower. Smell that. It is last summer.', 'It is a recipe for toast. "One. Make toast." Very clear.', 'It is a thank you letter for my thank you letter. I had better write one back.', 'They want to know if I can borrow a cup of sugar. No, wait. If THEY can.'];
const postHouse = K => { const { Z, S, P: P_ } = K, ok = (x, z) => !Z.solids.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 3.2) && pathD(Z.path, x, z) > 3.4; let at_ = [13, 34]; for (let i = 0; i < 90; i++) { const x = 7 + i % 9 * 1.5, z = 27 + Math.floor(i / 9) * 1.4; if (ok(x, z) && ok(x + 1.5, z - 2)) { at_ = [x, z]; break; } } const [x, z] = at_; S.post = { x, z }; K.put([P_('box', '#8a5a3c', 0, 1.4, 0, .3, 2.8, .3), P_('box', '#5a8ae0', 0, 3.3, 0, 2.6, 1.6, 1.8), P_('cone', '#e8405a', 0, 4.7, 0, 3, 1.2, 2.6, 0, .78), ...[-.7, 0, .7].map(v => P_('cyl', '#33203a', v, 3.4, .92, .5, .06, .5, PI / 2))], x - .4, z - 2.2, 1, .1, .5, 3.4); K.put([P_('cyl', '#e8405a', 0, .8, 0, 1, 1.6, 1), P_('half', '#e8405a', 0, 1.55, 0, 1.1, .7, 1.1), P_('box', '#33203a', 0, 1.2, .5, .5, .09, .06)], x + 2, z - 1.2, 1, 0, .6, 2); const l = sprite('Pigeon Post', { h: .8 }); l.position.set(x, 5.9, z - 2); Z.g.add(l); };
async function postOffice() {
  const n = 'Mrs Flap, Pigeon Post'; if (SV.q < 1) return says(n, 'Coo! You are new. Go and say hello to Bristle first, by the path. Then come and see me. I always need help with the letters.');
  if (SV.job) { const { z, p } = findPlace(SV.job.to); if (await talk(n, `You still have a letter for ${first(p)}, at ${theName(p.name)}${z === 'tree' ? '' : ` in ${theName(ZI[z].name)}`}. Would you like to keep it?`, ['Yes, I am on my way', 'No, take it back'])) { SV.job = null; save(); hud(); } return; }
  const L = LANDS.filter(z => z === 'tree' || NET.canGo(z)).flatMap(z => WIDE[z].places.filter(p => p.id !== SV.lastJob && !(z === 'snow' && SV.q < 12 && p.z < 0)).map(p => ({ z, p }))), three = shuffle(L).slice(0, 2);
  const i = await talk(n, `Coo! ${SV.stamps ? `You have delivered ${SV.stamps} ${SV.stamps === 1 ? 'letter' : 'letters'}. ` : 'I have a hundred letters, and only two wings. '}${SV.stamps < 5 ? 'Deliver five, and you shall have a proper post cap. ' : ''}Which one will you take?`, [...three.map(({ z, p }) => `To ${first(p)}, ${z === 'tree' ? p.name : ZI[z].name}`), 'Not today']); if (i >= three.length) return;
  const { z, p } = three[i]; SV.job = { to: p.id }; save(); await says(n, `Here you are. ${pick(LETTERS)}`, `It is for ${first(p)}, at ${theName(p.name)}${z === 'tree' ? '. That is just down the path.' : `. Go up the ladder to ${theName(ZI[z].name)}.`}`); hud();
}
async function deliver(p) {
  SV.lastJob = p.id; await says(p.n, pick(REPLIES)); await talk(p.n, 'You have to answer a question to sign for it. Those are the rules. Pigeons love rules.', ['All right']); const k = await quiz('Sign here, please', [pick(['maths', 'english', 'world'])]), gift = k ? 12 : 8;
  SV.job = null; SV.stamps++; save(); coins(gift); hud(); const s = SV.stamps; if (s === 5) { SV.own.push('postcap'); SV.look.hat = 'postcap'; rebuild(); save(); sfx.win(); await says('', 'Five letters delivered! A small parcel drops out of the sky. It is a real Pigeon Post cap, and it is just your size.'); } else if (s % 10 === 0) { coins(40); toast(`${s} letters delivered! Mrs Flap sends you 40 extra petals.`, 4200); } else toast(`Letter delivered! ${gift} petals.`, 3400); return true;
}
// ---------- choosing a land, and the quest page ----------
const landRow = z => { const L = WIDE[z].places, h = L.filter(p => favOf(p).s === 2).length; return `${h} of ${L.length} helped${tale(z) === 1 ? '. The big quest is ready!' : tale(z) === 2 ? '. Big quest done!' : ''}`; };
async function pickLand() { return withPanel(async () => {
  const p = panel(`<div class="top"><h2>Which land would you like?</h2><button class="btn go" data-v="">Climb down</button></div><div class="lands">${LANDS.slice(1).map(z => { const on = NET.canGo(z), ms_ = missionStep()?.[0] === z, at_ = storyStep()?.[0] === z, job = SV.job && findPlace(SV.job.to).z === z; return `<button class="btn${on && ms_ ? ' next' : ''}" data-v="${z}" ${on ? '' : 'disabled'} style="--a:${ZI[z].sky[0]};--b:${ZI[z].sky[2]}"><b>${esc(ZI[z].name)}</b><small>${on ? landRow(z) : 'This land has not blown in yet.'}${ms_ && on ? '<br><b>Your secret mission is here.</b>' : ''}${at_ && on ? '<br>Your story goes here next.' : ''}${job ? '<br>Your letter goes here.' : ''}</small></button>`; }).join('')}</div>`, 'wide'); return click(p, 'button'); }); }
async function questPage() { while (true) {
  const g = storyStep(), t = g ? (typeof g[1] === 'function' ? g[1]() : g[1]) : 'Finished! The wish-blossoms are home, and so is the music.', L = LANDS.flatMap(z => WIDE[z].places.filter(p => favOf(p).s === 1).map(p => `${esc(first(p))} is waiting for you at ${esc(theName(p.name))}${z === 'tree' ? '' : `, ${esc(theName(ZI[z].name))}`}.`)), job = SV.job && findPlace(SV.job.to), row = (a, b) => `<div class="item"><div><h3>${a}</h3><p>${b}</p></div></div>`;
  const p = panel(`<div class="top"><h2>Quests and pets</h2><button class="btn go" data-v="x">Back</button></div>${row('The story', esc(t))}${L.length ? row('Started', L.join('<br>')) : ''}${row('Pigeon Post', job ? `You have a letter for ${esc(first(job.p))}, at ${esc(theName(job.p.name))}.` : `${SV.stamps} delivered. Mrs Flap, near the bottom of the Tree, always has more.`)}<h3>Pets</h3><p class="dim">Help everybody in one of these lands, then finish its big quest to win a pet. There is an egg in a nest near the Tree, too, and Popkin has pets at the Party Stall. Tap the paw button to stroke, feed, teach or ride the pet you have with you.</p><div class="opts">${[...petLands, ...Object.keys(MOREPETS)].map(z => SV.tales.includes(z) ? `<button class="btn" data-v="${z}" aria-pressed="${SV.pet === z}">${SV.pet === z ? '✓ ' : ''}${esc(SV.pets[z]?.n ? petName(z) + ', ' + petDef(z).petName.replace(/^.* the /, 'the ') : petDef(z).petName)}</button>` : `<button class="btn" disabled>? from ${z === 'egg' ? 'an egg near the Tree' : z === 'echo' ? "Grizzle's story" : MOREPETS[z]?.shop ? 'the Party Stall' : esc(theName(ZI[z].name))}</button>`).join('')}${SV.pet ? '<button class="btn" data-v="none">Let my pet have a nap</button>' : ''}</div>${row('Neighbours', LANDS.map(z => `${esc(ZI[z].name)}: ${landRow(z)}`).join('<br>'))}`, 'wide'), v = await click(p, 'button:not([disabled])');
  if (v === 'x') return; dismount(true); trick = null; SV.pet = v === 'none' ? '' : v; save(); sfx.chime(); } }
