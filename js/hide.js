// Hide and seek, together or on your own. One fairy counts while the rest hide, and hiders can turn into toadstools, flowers and parcels.
// Every device keeps its own copy of the game. The one who finds somebody tells the others, so nobody has to be in charge.
const HIDES = [['toadstool', () => at(PROPS.shroom('#e8405a'), 0, 0, 0, 1.35)], ['purple toadstool', () => at(PROPS.shroom('#b06ad0'), 0, 0, 0, 1.15)], ['flower', () => at(PROPS.bigflower('#ff9ccb', '#fff2c0'), 0, 0, 0, .95)], ['little fir tree', () => at(PROPS.pine('#3d8558', '#55a06a'), 0, 0, 0, .62)], ['rock', () => at(PROPS.rock('#a8a0b0'), 0, 0, 0, 1.25)], ['parcel', () => [P('box', '#d09a58', 0, .55, 0, 1.2, 1.1, 1), P('box', '#e8405a', 0, .56, 0, 1.24, 1.12, .16), P('box', '#e8405a', 0, .56, 0, .16, 1.12, 1.04), P('sph', '#e8405a', -.2, 1.2, 0, .4, .24, .16, 0, 0, .4), P('sph', '#e8405a', .2, 1.2, 0, .4, .24, .16, 0, 0, -.4)]], ['lamp post', () => [...PROPS.lamp(), P('sph', '#ffdf8a', .5, 1.86, 0, .36, .42, .36)]], ['cupcake', () => at(PROPS.cupcake('#ff9ccb', '#d8a060'), 0, 0, 0, .42)]];
const ARENAS = ['tree', 'sugar', 'moon', 'giant', 'dino', 'clock', 'dragon'], HIDE_S = 30, SEEK_S = 180, AR = 38;
let hs = null, disguise = 0, hideM = null, hideBackTo = null, hideAsk = null, lookT = 0, warnT = 0; const hideEl = document.createElement('div'); hideEl.id = 'count'; hideEl.hidden = true; document.body.append(hideEl);
const listOf = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
const hideProp = i => merge(HIDES[clamp(i, 1, HIDES.length) - 1][1](), flat), hname = u => u === NET.uid ? SV.name : hs?.names[u] || 'Somebody', seeking = () => hs && hs.seek.has(NET.uid), hs_ = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---------- asking everybody ----------
const hideZones = who => ARENAS.filter(z => NET.canGo(z) && who.every(p => z === 'tree' || p.q >= (z === 'moon' ? 16 : 6)));
async function hideSign() { if (NET.live().some(p => p.z)) { const i = await talk('', 'The sign has two eyes painted on it, and one of them winks at you. Who would you like to play with?', ['My family', 'The little fairies', 'Never mind']); if (i === 0) return hideInvite(); if (i === 2) return; } else if (await talk('', 'The sign has two eyes painted on it, and one of them winks at you.\n\nFive little fairies want to play hide and seek. They can turn into toadstools, flowers and all sorts, so look for things that were not there before.', ['Count to five!', 'Not now'])) return; return hideSolo(); }
async function hideInvite(next) {
  if (busy || race || slide || hs) return; const L = NET.live().filter(p => p.z); if (!L.length) return toast('Nobody else is ready to play just now.'); let seek = next?.seek, z = next?.z;
  if (!seek || seek !== NET.uid && !L.some(p => p.uid === seek)) { const i = await talk('', 'Hide and seek! Who is going to count and look for the others?', ['Me', ...L.map(p => p.name), 'Surprise us', 'Never mind']); if (i > L.length + 1) return; seek = i === L.length + 1 ? pick([NET.uid, ...L.map(p => p.uid)]) : i ? L[i - 1].uid : NET.uid; }
  if (!z) { const O = hideZones(L); z = 'tree'; if (O.length > 1) { const i = await talk('', 'Where shall we play?', [...O.map(o => o === 'tree' ? 'Round the Tree' : ZI[o].name), 'Never mind']); if (i >= O.length) return; z = O[i]; } }
  const id = NET.uid + '-' + Date.now(), A = hideAsk = { id, yes: [], no: [], ask: L.map(p => p.uid) }; NET.send({ k: 'hide?', id, z, s: seek }); toast('Asking the others. Get ready!', 6000); busy++; release(); try { for (let i = 0; i < 200 && A.yes.length + A.no.length < A.ask.filter(u => NET.pals.has(u)).length; i++) await wait(100); } finally { busy--; hideAsk = null; }
  const who = [NET.uid, ...A.yes.filter(u => NET.pals.has(u))]; if (who.length < 2) return toast('Nobody can play just now. Try again in a minute.'); if (!who.includes(seek)) seek = pick(who); const m = { k: 'hide-go', id, z, s: seek, who }; NET.send(m); return hideStart(m, true);
}
async function hideAsked(p, m) { // wait a moment if they are in the middle of something small
  for (let i = 0; i < 90 && busy; i++) await wait(100); const no = () => NET.send({ k: 'hide-no', id: m.id }, p); if (busy || !playing || race || slide || !Z || hs || !Object.hasOwn(ZI, m.z)) return no(); const s = m.s === NET.uid ? 'You will be the one who counts!' : `${m.s === p.uid ? p.name : NET.pals.get(m.s)?.name || 'Somebody'} is going to count.`;
  if (await talk(p.name, `${p.name} wants to play hide and seek! ${s}`, ['Play!', 'Not now'])) return no(); NET.send({ k: 'hide-yes', id: m.id }, p);
}
function hideHear(p, m) { // returns true when the message was about hide and seek
  if (typeof m.k !== 'string' || !m.k.startsWith('hide')) return false; const id = tidy(m.id, 60), u = tidy(m.u, 30);
  if (m.k === 'hide?') { if (ARENAS.includes(m.z)) hideAsked(p, { id, z: m.z, s: tidy(m.s, 30) }); return true; }
  if (m.k === 'hide-yes' || m.k === 'hide-no') { if (hideAsk?.id === id && !hideAsk.yes.includes(p.uid) && !hideAsk.no.includes(p.uid)) hideAsk[m.k === 'hide-yes' ? 'yes' : 'no'].push(p.uid); return true; }
  if (m.k === 'hide-go') { const who = (Array.isArray(m.who) ? m.who : []).slice(0, 8).map(x => tidy(x, 30)); if (who.includes(NET.uid) && ARENAS.includes(m.z) && !hs) hideStart({ id, z: m.z, s: tidy(m.s, 30), who }); return true; }
  if (!hs || id !== hs.id) return true; if (m.k === 'hide-got') hideFound(u, p.uid); if (m.k === 'hide-out') hideGone(p.uid);
  if (m.k === 'hide-peep' && hs.hid.has(p.uid)) peep(p.uid, fin(m.x), fin(m.y), fin(m.w)); return true;
}

// ---------- the game ----------
const hideMid = z => { const [x, y] = ZI[z].start, l = Math.hypot(x, y) || 1, k = Math.max(0, l - 14) / l; return { x: x * k, z: y * k }; };
async function hideStart(m, host) {
  for (let i = 0; i < 80 && busy; i++) await wait(100); if (busy || slide) return NET.send({ k: 'hide-out', id: m.id }); seat = null; race = null; hunt = null; if (!hideBackTo) hideBackTo = { z: Z.room ? 'tree' : Z.id, p: Z.room ? null : me.safe.clone() }; const who = m.who, names = {}; for (const u of who) names[u] = u === NET.uid ? SV.name : NET.pals.get(u)?.name || 'Somebody';
  hs = { id: m.id, z: m.z, who, names, first: m.s, host, seek: new Set([m.s]), hid: new Set(who.filter(u => u !== m.s)), got: [], phase: 'hide', bots: m.bots ? [] : null, mid: hideMid(m.z), at: Date.now() + (m.bots ? 5 : HIDE_S) * 1000 + 700 }; hs.end = hs.at + SEEK_S * 1000; const G0 = hs; busy++; release();
  try { await fadeTo(() => { if (Z.id !== m.z) enter(m.z); const s = ZI[m.z].start, i = Math.max(0, who.indexOf(NET.uid)), a = i * 1.6, x = s[0] + Math.sin(a) * 1.8, z = s[1] + Math.cos(a) * 1.8; place(x, Z.top(x, z) + .05, z, PI); hs.wall = new T.Mesh(new T.CylinderGeometry(AR + .6, AR + .6, 34, 48, 1, true).translate(0, 8, 0), new T.MeshBasicMaterial({ color: '#ffc4ec', transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false, fog: false })); hs.wall.position.set(hs.mid.x, 0, hs.mid.z); Z.g.add(hs.wall); if (m.bots) hideBots(m.bots); }); save(); } finally { busy--; }
  if (hs !== G0) return; if (seeking()) { busy++; release(); hideEl.hidden = false; let n = -1; try { while (hs === G0 && Date.now() < hs.at) { const k = Math.ceil((hs.at - Date.now()) / 1000); if (k !== n) { n = k; hideEl.innerHTML = `<p>No peeking!</p><b>${k}</b><p>${m.bots ? 'The little fairies are hiding.' : 'Everybody is hiding.'}</p>`; tone(k < 4 ? 660 : 440, .12, .08); } await wait(80); } } finally { hideEl.hidden = true; busy--; } if (hs === G0) toast('Ready or not, here you come! Go close to anything odd and tap Look here.', 5000); }
  else toast('Quick, hide! Tap the pink button to turn into something.', 5000);
}
function hideBots(n) { let t = 0; const s = ZI[hs.z].start; while (hs.bots.length < n && t++ < 900) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * (AR - 4), x = hs.mid.x + Math.cos(a) * r, z = hs.mid.z + Math.sin(a) * r, y = Z.h(x, z); if (y < -.3 || Math.hypot(x, z) > Z.R - 3 || Math.hypot(x - s[0], z - s[1]) < 9 || Z.trunk && Math.hypot(x, z) < 12.5 || Z.solids.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 1.2) || Z.top(x, z) > y + .3 || hs.bots.some(b => Math.hypot(b.x - x, b.z - z) < 9)) continue; const m = hideProp(R(1, HIDES.length)); m.position.set(x, y, z); m.rotation.y = a; Z.g.add(m); const u = 'bot' + hs.bots.length; hs.names[u] = ['Dot', 'Bramble', 'Fizz', 'Clover', 'Button'][hs.bots.length]; hs.bots.push({ u, x, y, z, m }); hs.hid.add(u); } }
const hideSolo = () => hideStart({ id: 'solo' + Date.now(), z: 'tree', s: NET.uid, who: [NET.uid], bots: 5 });
const hiders = () => hs.bots ? hs.bots.filter(b => hs.hid.has(b.u)) : [...hs.hid].map(u => NET.pals.get(u)).filter(p => p && p.z === hs.z).map(p => ({ u: p.uid, x: p.x, y: p.y, z: p.tz }));
function hideAct() {
  const f = { x: me.p.x + Math.sin(me.yaw), y: me.p.y, z: me.p.z + Math.cos(me.yaw) }; if (hs.phase === 'seek' && seeking()) return clock < lookT ? null : { ...f, label: 'Look here!', run: async () => hideLook() }; if (seeking() || me.air > 0) return null;
  return { ...f, label: disguise ? 'Change shape' : 'Turn into something', run: async () => setDisguise(disguise ? disguise % HIDES.length + 1 : R(1, HIDES.length)) };
}
function setDisguise(n) { if (hideM) { bin(hideM); hideM = null; } if (disguise !== n) burst(me.p.x, me.p.y + 1, me.p.z, '#fff0b0', 20, 4); disguise = n; if (n) { hideM = hideProp(n); hideM.rotation.y = me.yaw; scene.add(hideM); sfx.chime(); toast(`You are a ${HIDES[n - 1][0]}! Keep still, or you will change back.`, 3000); } }
function hideLook() { // anybody hiding close by is found. If not, you are told whether you are getting warmer.
  lookT = clock + 1.1; casting = .4; sfx.zap(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; burst(me.p.x + Math.cos(a) * 2.6, me.p.y + .7, me.p.z + Math.sin(a) * 2.6, '#ffe066', 1, 1); } const L = hiders().map(h => ({ h, d: Math.hypot(h.x - me.p.x, h.z - me.p.z) })).sort((a, b) => a.d - b.d); let any = 0;
  for (const { h, d } of L) if (d < 3.9 && Math.abs(h.y - me.p.y) < 5) { any = 1; NET.send({ k: 'hide-got', id: hs.id, u: h.u }); hideFound(h.u, NET.uid); if (!hs) return; } if (any || !L.length) return; const d = L[0].d; toast(d < 9 ? 'Nobody here, but you are HOT! Very close!' : d < 18 ? 'Nobody here. You are getting warm.' : d < 30 ? 'Nobody here. A bit chilly.' : 'Nobody here. Brrr, you are cold!', 2400);
}
function hideFound(u, by) {
  if (!hs || !hs.hid.has(u)) return; hs.hid.delete(u); hs.got.push([u, by]); hs.seek.add(u); const b = hs.bots?.find(b => b.u === u), p = NET.pals.get(u), q = u === NET.uid ? me.p : b || (p ? { x: p.x, y: p.y, z: p.tz } : null); if (q) for (const c of FLOWERS) burst(q.x, q.y + 1, q.z, c, 12, 6); sfx.win(); if (p) undisguise(p);
  if (b) { bin(b.m); const n = person(b.x, b.z, { look: { hair: R(0, 6), hairColour: R(0, 10), outfit: R(0, 8), skin: R(0, 7), wingColour: R(0, 5) }, dance: 1, ghost: 1 }, 0, .7); b.m = n.m; }
  if (u === NET.uid) { setDisguise(0); toast(hs.hid.size ? `${hname(by)} found you! Now you can help to look.` : `${hname(by)} found you!`, 4500); } else toast(by === NET.uid ? `You found ${hname(u)}!${hs.hid.size ? ` ${hs.hid.size} to go.` : ''}` : `${hname(by)} found ${hname(u)}!`, 3200); if (!hs.hid.size) hideEnd();
}
function hideGone(u) { if (!hs || !hs.who.includes(u) || hs.bots) return; hs.hid.delete(u); hs.seek.delete(u); hs.who = hs.who.filter(x => x !== u); if (hs.who.length < 2 || !hs.seek.size) { hideClear(); toast('That is the end of the game. Somebody had to go.', 4000); } else if (!hs.hid.size) hideEnd(); }
function hideClear() { setDisguise(0); if (hs?.wall) bin(hs.wall); for (const b of hs?.bots || []) bin(b.m); hs = null; $('banner').hidden = true; if (hideBackTo) hideBackTo.t = clock + 60; for (const p of NET.pals.values()) undisguise(p); hud(); }
async function hideEnd() {
  const g = hs, meHid = g.hid.has(NET.uid), mine = g.got.filter(x => x[1] === NET.uid).length, left = [...g.hid].map(hname), secs = Math.max(1, Math.round((Date.now() - g.at) / 1000)); hideClear(); const prize = g.bots ? mine * 3 + (left.length ? 0 : 5) : (meHid ? 15 : 5) + mine * 5; coins(prize); sfx.win(); party = Math.max(party, .1);
  const N = u => u === NET.uid ? 'you' : g.names[u], rec = g.bots && !left.length && (!SV.seek || secs < SV.seek); if (rec) { SV.seek = secs; save(); } const order = g.got.map(([u, by]) => `${N(by)[0].toUpperCase() + N(by).slice(1)} found ${N(u)}.`).join(' ');
  const text = g.bots ? left.length ? `Time is up! You found ${mine} of 5. ${listOf(left)} giggled the whole time.` : `You found all five in ${hs_(secs)}!${rec ? ' That is your best time yet.' : ''}` : left.length ? `Time is up! ${meHid ? 'Nobody found you! You are a brilliant hider.' : `${listOf(left)} ${left.length > 1 ? 'were' : 'was'} never found!`} ${order}` : `Everybody has been found! ${order}`;
  await wait(1200); for (let i = 0; i < 60 && busy; i++) await wait(100); if (hs || busy) return; const again = g.bots || g.host, i = await talk('Hide and seek', `${text}\n\nYou win ${prize} petals.`, again ? ['Play again', 'Finish'] : ['Well done, everybody!']); if (!again || i) { if (g.host) toast('Tap the speech button to play again.'); return; } if (g.bots) return hideSolo(); const nx = g.got.map(x => x[0]).find(u => u !== g.first && (u === NET.uid || NET.pals.has(u))); return hideInvite({ z: g.z, seek: nx || pick([NET.uid, ...NET.live().map(p => p.uid)].filter(u => u !== g.first)) });
}
async function hideMenu() { if (busy) return; const i = await talk('', 'You are in the middle of hide and seek.', ['Keep playing', ...(hs?.bots ? [] : ['Say something']), 'Stop playing']); if (!hs || !i) return; if (i === 1 && !hs.bots) return NET.sayMenu(); NET.send({ k: 'hide-out', id: hs.id }); hideClear(); toast('You have stopped playing.'); }
function hideGoal() { const n = hs.hid.size, a = hs.hint && clock < hs.hint.t ? hs.hint : null; return { text: hs.phase === 'hide' ? 'Find somewhere to hide!' : seeking() ? a ? 'You heard a giggle over there!' : `Look for ${n} ${n === 1 ? 'fairy' : 'fairies'}. Could that toadstool be one?` : 'Shh! Keep very still', at: seeking() ? a : null }; }

// ---------- as it goes along ----------
function hideWalk() { // stay inside the ring, and not too far up in the sky
  const dx = me.p.x - hs.mid.x, dz = me.p.z - hs.mid.z, d = Math.hypot(dx, dz); if (d > AR) { me.p.x = hs.mid.x + dx / d * AR; me.p.z = hs.mid.z + dz / d * AR; if (clock > warnT) { warnT = clock + 4; toast('Stay inside the ring!'); } } if (me.p.y > 15) { me.p.y = 15; me.vy = Math.min(0, me.vy); }
}
function peep(u, x, y, z) { // after a while hiders cannot help giggling
  [1200, 1500, 1350, 1650].forEach((f, i) => tone(f, .09, .06, 'triangle', i * .1)); const a = Math.random() * 6.28, r = 1 + Math.random() * 3; for (let i = 0; i < 5; i++) burst(x + Math.cos(a) * r, y + 1 + i * 1.6, z + Math.sin(a) * r, pick(FLOWERS), 6, 2); if (seeking()) { hs.hint = { x: x + Math.cos(a) * r, y, z: z + Math.sin(a) * r, t: clock + 5 }; toast('Tee hee! Somebody giggled. Follow the arrow!', 3000); hud(); setTimeout(() => hs && hud(), 5200); }
}
let hideT = 0; function hideTick(dt) {
  if (!hs) return; if (Z.id !== hs.z) { NET.send({ k: 'hide-out', id: hs.id }); return hideClear(); }
  if (disguise) { if (me.sp > .9 || me.air > .05) setDisguise(0); else { hero.visible = false; blob.visible = false; if (pal) pal.visible = false; hideM.position.copy(me.p); } } if (petM && !seeking()) petM.visible = false; if (pal && !seeking()) pal.visible = false;
  if ((hideT -= dt) > 0) return; hideT = .2; const now = Date.now(), b = $('banner'); if (hs.phase === 'hide' && now >= hs.at) { hs.phase = 'seek'; hs.peep = hs.at + (hs.bots ? 40 : 60) * 1000 + Math.random() * 5000; if (!seeking()) { tone(880, .5, .12); toast('Shh! They are coming to look!'); } hud(); }
  b.hidden = !!busy; b.innerHTML = hs.phase === 'hide' ? `<b>${Math.max(0, Math.ceil((hs.at - now) / 1000))}</b>Hide!` : `<b>${hs_(Math.max(0, (hs.end - now) / 1000))}</b>${hs.hid.size} still hiding`;
  if (hs.phase !== 'seek') return; if (now > hs.end + (hs.host || hs.bots ? 0 : 600)) return hideEnd();
  if (now > hs.peep) { hs.peep = now + 13000; if (hs.bots) { const h = pick(hiders()); if (h) peep(h.u, h.x, h.y, h.z); } else if (hs.hid.has(NET.uid)) { NET.send({ k: 'hide-peep', id: hs.id, x: +me.p.x.toFixed(1), y: +me.p.y.toFixed(1), w: +me.p.z.toFixed(1) }); peep(NET.uid, me.p.x, me.p.y, me.p.z); } }
}
const undisguise = p => { if (p.dm) { bin(p.dm); p.dm = null; p.dn = 0; } };
function hideDraw(p) { // how another player looks while a game is on. Returns true when there is nothing more to draw.
  const on = !!hs && hs.who.includes(p.uid), secret = on && hs.hid.has(p.uid); if (p.tag) p.tag.visible = !secret; if (p.lm) p.lm.visible = !secret; if (p.pm) p.pm.visible = !secret; if (p.bub && secret) NET.unbubble(p);
  if (on && p.dis) { if (p.dn !== p.dis) { undisguise(p); p.dm = hideProp(p.dis); p.dn = p.dis; p.dm.rotation.y = p.r; scene.add(p.dm); } p.dm.position.copy(p.m.position); p.m.visible = false; return true; } if (p.dm) undisguise(p); p.m.visible = true; return secret;
}
const hideBack = () => hideBackTo && clock < hideBackTo.t && (hideBackTo.z !== Z.id || hideBackTo.p && Math.hypot(hideBackTo.p.x - me.p.x, hideBackTo.p.z - me.p.z) > 25) ? { x: me.p.x, y: me.p.y, z: me.p.z, label: 'Back to where I was', run: async () => { const b = hideBackTo; hideBackTo = null; if (b.z !== Z.id) await travel(b.z); if (b.p) place(b.p.x, b.p.y + .05, b.p.z); } } : (hideBackTo && hideBackTo.t && clock > hideBackTo.t && (hideBackTo = null), null);
