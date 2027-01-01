// Playing together. Up to eight devices that share a family code link straight to one another, with no server of our own.
// Each device takes a numbered place (code-1, code-2...) and links to every other place, so nobody has to be the host.
// Every player keeps their own story, petals and questions. What is shared: seeing each other, sparkles, waves and races.
const NWORDS = 'acorn amber apple arrow aspen badger barley beacon berry birch bramble breeze bridge candle castle cedar cherry cloud clover comet copper coral cricket crystal daisy dragon ember falcon feather fern fiddle forest fox garnet ginger harbour hazel heron holly honey ivy jasper juniper kettle kite lantern lark lemon lilac maple marble meadow mint moon moss nettle nutmeg oak ocean olive orchard otter owl panda parsley pebble pepper pine planet plum poppy puffin quartz quill rabbit raven river robin rocket rose saffron sage sailor silver snow sparrow spruce star stone summer swallow thistle thunder tiger tulip turtle velvet violet walnut willow winter wren yarrow'.split(' ');
const SAYS = ['Hello!', 'Over here!', 'Follow me!', 'Wait for me!', 'Can you help me?', 'Well done!', 'Thank you!', "Let's dance!", 'Hooray!', 'Yes!', 'No, thank you.'], MOVES = { 0: 'wave', 7: 'dance', 8: 'cheer' };
const PCOL = ['#9fe4ff', '#ffb3d6', '#a8f0b8', '#ffe066', '#d8b8ff', '#ffb890', '#9ff0e4', '#ffffff'];
const fin = (v, lo = -500, hi = 500) => Number.isFinite(v) ? clamp(v, lo, hi) : 0, tidy = (s, n = 14) => String(s ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, n), isCol = c => /^#[0-9a-f]{6}$/i.test(c);
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { } } };
const NET = {
  uid: store.get('cloudtop-uid') || (() => { const u = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); store.set('cloudtop-uid', u); return u; })(),
  code: '', peer: null, slot: 0, state: 'off', conns: new Set(), pals: new Map(), sendT: 0, dialT: 0, lastP: '', lastSent: 0, sent: '', retry: null, gen: 0,
  fight: null, fights: Math.floor(Math.random() * 1e6), aid: [], move: '', moveT: 0, dash: null,
  clean: s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''), ok: s => /^[a-z]+-[a-z]+-[a-z]+-\d\d$/.test(s),
  make() { const r = new Uint32Array(4); crypto.getRandomValues(r); return [0, 1, 2].map(i => NWORDS[r[i] % NWORDS.length]).join('-') + '-' + (10 + r[3] % 90); },
  use(code) { NET.stop(); NET.code = code; store.set('cloudtop-family', code); if (code) NET.open(1); NET.chips(); },
  id: n => `cloudtop-${NET.code}-${n}`,
  // ---------- linking ----------
  open(slot) {
    if (typeof Peer === 'undefined') { NET.state = 'failed'; return; } clearTimeout(NET.retry); const gen = ++NET.gen, mine = () => gen === NET.gen; if (NET.peer) try { NET.peer.destroy(); } catch { }
    NET.slot = slot; NET.state = 'linking'; const p = NET.peer = new Peer(NET.id(slot), { debug: 0, ...(window.NETCFG || {}) });
    p.on('open', () => { if (!mine()) return; NET.state = 'on'; NET.dialT = 0; NET.dial(); NET.chips(); });
    p.on('connection', c => mine() && NET.adopt(c));
    p.on('disconnected', () => { if (!mine() || p.destroyed) return; setTimeout(() => { if (mine() && !p.destroyed && p.disconnected) try { p.reconnect(); } catch { NET.again(slot); } }, 2500); });
    p.on('error', e => { if (!mine() || e.type === 'peer-unavailable' || e.type === 'webrtc') return; if (e.type === 'unavailable-id') return NET.open(slot % 8 + 1); NET.state = NET.live().length ? 'on' : 'failed'; NET.again(slot); NET.chips(); });
  },
  again(slot) { clearTimeout(NET.retry); NET.retry = setTimeout(() => NET.code && NET.open(slot), 6000); },
  stop() { clearTimeout(NET.retry); NET.gen++; for (const c of NET.conns) try { c.close(); } catch { } NET.conns.clear(); for (const p of [...NET.pals.values()]) NET.drop(p, true); if (NET.peer) try { NET.peer.destroy(); } catch { } NET.peer = null; NET.state = 'off'; NET.code = ''; },
  dial() { if (!NET.peer || NET.peer.disconnected || NET.peer.destroyed || NET.state !== 'on') return; const now = Date.now(); for (let n = 1; n < NET.slot; n++) { const id = NET.id(n); if ([...NET.conns].some(c => c.peer === id && (c.open || now - c.born < 11000))) continue; const c = NET.peer.connect(id, { reliable: true, serialization: 'json' }); if (c) NET.adopt(c); } },
  adopt(c) { if (NET.conns.size > 14) return c.close(); c.born = c.last = Date.now(); NET.conns.add(c); const hello = () => c.send(NET.hello()); c.open ? hello() : c.on('open', hello); c.on('data', m => { c.last = Date.now(); try { NET.hear(c, m); } catch (e) { console.warn('together', e); } }); const gone = () => { NET.conns.delete(c); const p = NET.pals.get(c.uid); if (p && p.c === c) NET.drop(p); }; c.on('close', gone); c.on('error', gone); },
  send(m, p) { for (const x of p ? [p.c] : NET.live().map(p => p.c)) if (x.open) try { x.send(m); } catch { } },
  live: () => [...NET.pals.values()].filter(p => p.c?.open),
  drop(p, quiet) { NET.hide(p); NET.pals.delete(p.uid); hideGone(p.uid); if (!quiet && playing) toast(`${p.name} has gone.`); NET.chips(); },
  hello: () => ({ k: 'hi', u: NET.uid, n: tidy(SV.name) || 'A new fairy', look: SV.look, t: SV.trail, pal: SV.pal, pet: SV.pet, pw: petWear(SV.pet), b: blooms(), q: SV.q, home: homeOut(), mk: mkOut() }),
  // ---------- hearing from the others ----------
  hear(c, m) {
    if (!m || typeof m !== 'object') return;
    if (m.k === 'hi') {
      const u = tidy(m.u, 30); if (!u || u === NET.uid) return c.close(); let p = NET.pals.get(u); const isNew = !p; if (p && p.c !== c) { const o = p.c; p.c = c; NET.conns.delete(o); setTimeout(() => { try { o.close(); } catch { } }, 1500); }
      if (!p) NET.pals.set(u, p = { uid: u, c, z: '', x: 0, y: 0, tz: 0, r: 0, sp: 0, heard: 0, lp: V(0, 0, 0) }); c.uid = u; const look = { ...DEFAULT_LOOK, hat: '' }; for (const k in LOOK) if (Number.isInteger(m.look?.[k]) && LOOK[k][m.look[k]] !== undefined) look[k] = m.look[k]; if (SHOP.some(s => s.slot === 'hat' && s.id === m.look?.hat)) look.hat = m.look.hat; look.rainbow = Object.hasOwn(WINGID, m.look?.rainbow || '') ? String(m.look.rainbow) : ''; look.hold = Object.hasOwn(HOLD, m.look?.hold || '') ? m.look.hold : '';
      const q = m.pal; Object.assign(p, { name: tidy(m.n) || 'A new fairy', look, trail: Object.hasOwn(TRAILS, m.t || '') ? m.t : '', pw: Object.hasOwn(PETWEAR, m.pw || '') ? m.pw : '', blooms: fin(m.b, 0, 4), pet: isPet(m.pet) ? m.pet : '', pal: q && typeof q === 'object' && isCol(q.col) ? { col: q.col, hair: LOOK.hair[q.hair] ? q.hair : 0, hc: LOOK.hairColour[q.hc] ? q.hc : 0, outfit: LOOK.outfit[q.outfit] ? q.outfit : 0 } : null });
      const key = JSON.stringify([p.name, p.look, p.pal, p.pet, p.pw]); if (key !== p.key) { p.key = key; NET.hide(p); } p.col ||= PCOL.find(x => ![...NET.pals.values()].some(o => o.col === x)) || PCOL[0];
      p.q = fin(m.q, 0, 99); if (m.home) homeSeen(u, p.name, cleanHome(m.home)); mkSeen(p, m.mk);
      if (isNew) { NET.sent = NET.lastP = ''; NET.sendT = 0; if (playing) { sfx.get(); toast(`${p.name} is here!`, 3500); } } return NET.chips();
    }
    const p = NET.pals.get(c.uid); if (!p || p.c !== c) return;
    if (m.k === 'p') { const z = Object.hasOwn(ZI, m.z) ? m.z : '', ho = z === 'house' ? tidy(m.h, 30) : ''; if (z !== p.z || ho !== p.hs || !!m.l !== !!p.slide) { p.z = z; p.hs = ho; p.slide = !!m.l; p.jump = 1; NET.chips(); } Object.assign(p, { x: fin(m.x), y: fin(m.y), tz: fin(m.w), r: fin(m.r, -1e4, 1e4), sp: fin(m.s, 0, 30), air: !!m.a, flap: !!m.f, dis: fin(m.d, 0, 20) | 0, move: ['wave', 'dance', 'cheer', 'sit', 'sleep', 'whee'].includes(m.e) ? m.e : '', v: fin(m.v, 0, 3) | 0, fz: fin(m.u, 0, 5) | 0, heard: Date.now() }); const f = m.g && typeof m.g === 'object' ? fin(m.g.i, 0, 1e9) : 0; if (f !== (p.fight || 0)) { p.fight = f; NET.unmud(p); NET.chips(); } p.big = !!m.g?.b; return; }
    if (m.k === 'say') { const t = SAYS[m.i]; if (!t) return; if (p.m) NET.bubble(p, t); if (playing) { toast(`${p.name}: ${t}`, 3500); tone(740, .12, .1); tone(988, .18, .1, 'triangle', .1); } return; }
    if (m.k === 'spark') { if (!NET.fight || m.f !== NET.fight.i || p.gave === m.f) return; p.gave = m.f; NET.aid.push({ name: p.name, col: p.col }); sfx.chime(); return toast(`${p.name} sent you a sparkle! It will pull out a thread.`, 3500); }
    if (m.k === 'blossom') return playing && toast(`${p.name} has found wish-blossom number ${fin(m.n, 1, 4)}!`, 4000);
    if (homeHear(p, m) || hideHear(p, m) || shopHear(p, m)) return;
    if (m.k === 'dash?') return NET.asked(p, tidy(m.id, 40)); const d = NET.dash; if (!d || m.id !== d.id) return;
    if (m.k === 'dash-yes' && d.mine) { d.yes.add(p.uid); NET.count(); } if (m.k === 'dash-no' && d.mine) { d.no.add(p.uid); NET.count(); } if (m.k === 'dash-go' && p.uid === d.by) d.go = 1;
    if (m.k === 'dash-end') { d.home.push(p.uid); if (playing) toast(`${p.name} reached the top in ${fin(m.t, 0, 999).toFixed(1)} seconds!`, 4500); }
  },
  // ---------- racing up the tree together ----------
  async race() { // ask everybody, wait a little while for answers, then all start at the same moment
    if (busy || race || slide || hs) return; const L = NET.live().filter(p => p.z); if (!L.length) return toast('Nobody else is ready to race just now.'); const d = NET.dash = { id: NET.uid + '-' + Date.now(), mine: 1, by: NET.uid, yes: new Set(), no: new Set(), ask: L.map(p => p.uid), home: [], go: 0 };
    NET.send({ k: 'dash?', id: d.id }); toast('Asking the others. Get ready!', 5000); d.timer = setTimeout(() => NET.count(true), 14000); await NET.line(d);
  },
  count(late) { const d = NET.dash; if (!d || d.go || !late && d.ask.some(u => NET.pals.has(u) && !d.yes.has(u) && !d.no.has(u))) return; clearTimeout(d.timer); d.go = d.yes.size ? 1 : -1; if (d.go > 0) setTimeout(() => NET.send({ k: 'dash-go', id: d.id }), 900); },
  async asked(p, id) {
    if (busy || !playing || race || slide || !Z || hs) return NET.send({ k: 'dash-no', id }, p); const d = NET.dash = { id, by: p.uid, home: [], go: 0 };
    if (await talk(p.name, `${p.name} wants to race everybody to the top of the Tree!`, ['Race!', 'Not now'])) { NET.send({ k: 'dash-no', id }, p); if (NET.dash === d) NET.dash = null; return; }
    if (d.go) return toast('They have already started. Ask for another race!'); NET.send({ k: 'dash-yes', id }, p); await NET.line(d);
  },
  async line(d) { // hold everyone at the starting place until the word go
    busy++; release(); let ok = false; try {
      if (Z.id !== 'tree') { await fadeTo(() => enter('tree')); save(); } const s = Z.spots.dash, a = Math.atan2(s.x, s.z) + (NET.slot - 2.5) * .09, r = Math.hypot(s.x, s.z), x = Math.sin(a) * r, z = Math.cos(a) * r; place(x, Z.top(x, z) + .05, z);
      for (let i = 0; i < 190 && !d.go; i++) await wait(100); if (d.go < 1) { toast('No race this time. Nobody was ready.'); return; } if (!d.mine) await wait(0); else await wait(900);
      const b = $('banner'); for (const n of [3, 2, 1]) { b.innerHTML = `<b>${n}</b>Ready to race`; b.hidden = false; tone(440, .2, .12); await wait(800); } ok = true;
    } finally { busy--; if (!ok && NET.dash === d) NET.dash = null; } race = { kind: 'dash', t: 0, n: 0, id: d.id }; tone(880, .5, .14); toast('Go!', 1200);
  },
  dashed(id, t) { const d = NET.dash; if (!d || d.id !== id) return ''; NET.send({ k: 'dash-end', id, t }); return ['You won the race! ', 'You came second! ', 'You came third! ', 'You came fourth! '][d.home.length] || 'You made it! '; },
  // ---------- helping ----------
  here: p => p.z === Z.id && (p.z !== 'house' || p.hs === (houseOf || NET.uid)),
  canHelp: p => p.fight && p.helped !== p.fight && p.z === Z.id,
  spark(p) { if (!NET.canHelp(p)) return; p.helped = p.fight; NET.send({ k: 'spark', f: p.fight }, p); casting = .5; sfx.zap(); toast(`You sent ${p.name} a sparkle!`); if (p.m) NET.orb(p); },
  helpAct() { const p = NET.live().find(p => NET.canHelp(p) && Math.hypot(p.x - me.p.x, p.tz - me.p.z) < 14 && Math.abs(p.y - me.p.y) < 5); return p ? { x: p.x, y: p.y, z: p.tz, r: 14, label: `Send ${p.name} a sparkle`, run: async () => NET.spark(p) } : null; },
  async orb(p) { const a = V(me.p.x, me.p.y + 1.6, me.p.z), e = V(p.x, p.y + 1.5, p.tz - (p.big ? 6.4 : 4.6)), s = new T.Mesh(G.ico, new T.MeshBasicMaterial({ color: '#ffe066' })); s.scale.setScalar(.45); scene.add(s); for (let i = 0; i <= 14; i++) { s.position.lerpVectors(a, e, i / 14); s.position.y += Math.sin(i / 14 * PI) * 1.4; burst(s.position.x, s.position.y, s.position.z, '#ffe066', 2, 1); await wait(24); } scene.remove(s); s.material.dispose(); burst(e.x, e.y, e.z, '#ffe066', 30, 6); },
  // ---------- seeing the others ----------
  label(p, text, h, col, bg) { const l = sprite(text, { h, col, bg }); p.m.add(l); return l; },
  bubble(p, t) { NET.unbubble(p); p.bub = NET.label(p, t, .8, '#3b1238', '#fff6e0'); p.bub.position.y = 3.55; p.bt = 4.5; },
  wipe(o) { o.parent?.remove(o); o.traverse(c => { if (c.geometry && !c.isSprite && !Object.values(G).includes(c.geometry)) c.geometry.dispose(); if (c.isSprite) { if (c.material.map !== dotTex) c.material.map?.dispose(); c.material.dispose(); } }); },
  unbubble(p) { if (p.bub) NET.wipe(p.bub); p.bub = null; }, unmud(p) { if (p.mud) NET.wipe(p.mud); p.mud = null; },
  show(p) {
    p.m = makeHero(p.look); p.tag = NET.label(p, p.name, .62, p.col); p.tag.position.y = 2.75; scene.add(p.m); p.jump = 1; if (p.pet) { const g = petModel(p.pet, p.pw); g.position.set(-1.2, 0, -.7); p.m.add(g); p.pm = g; }
    if (p.pal) { p.lm = makeHero({ ...DEFAULT_LOOK, hair: p.pal.hair, hairColour: p.pal.hc, outfit: p.pal.outfit, hat: '', ears: 1 }, { wingColour: p.pal.col }); p.lm.scale.setScalar(.4); const gl = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: p.pal.col, transparent: true, opacity: .45, depthWrite: false })); gl.scale.setScalar(4.4); gl.position.y = 1.2; p.lm.add(gl); scene.add(p.lm); }
  },
  hide(p) { NET.unmud(p); undisguise(p); palOff(p); if (!p.m) return; NET.unbubble(p); NET.wipe(p.m); if (p.lm) NET.wipe(p.lm); p.m = p.lm = p.pm = null; },
  pose(g, move) { const u = g.userData, q = clock * 9; u.b.rotation.z = 0; g.rotation.order = 'YXZ'; g.rotation.x = move === 'sleep' ? -PI / 2 : 0; if (cart && g === hero) { g.rotation.x = cart.pitch || 0; g.rotation.z = cart.roll || 0; } if (move === 'whee') u.arms[0].rotation.x = u.arms[1].rotation.x = -2.8 + Math.sin(q) * .15; if (move === 'sit' || move === 'whee') u.legs[0].rotation.x = u.legs[1].rotation.x = -1.45; if (move === 'sleep') u.legs[0].rotation.x = u.legs[1].rotation.x = 0; u.arms[0].rotation.z = u.arms[1].rotation.z = 0; if (move === 'wave') { u.arms[1].rotation.x = -2.8; u.arms[1].rotation.z = Math.sin(q) * .5; } if (move === 'dance') dance(u, 0); if (move === 'cheer') { u.arms[0].rotation.x = u.arms[1].rotation.x = -2.8; g.position.y += Math.abs(Math.sin(q * .8)) * .5; } },
  draw(p, dt) {
    if (!NET.here(p) || p.slide || slide || !playing || !p.c?.open || Date.now() - p.heard > 12000) return NET.hide(p); if (!p.m) NET.show(p);
    const m = p.m, o = m.position, k = p.jump || Math.hypot(p.x - o.x, p.y - p.gy, p.tz - o.z) > 14 ? 1 : Math.min(1, dt * 9); p.jump = 0; p.gy = k === 1 ? p.y : p.gy + (p.y - p.gy) * Math.min(1, dt * 12); o.x += (p.x - o.x) * k; o.z += (p.tz - o.z) * k; o.y = p.gy; m.rotation.y = turn(m.rotation.y, p.r, k === 1 ? 1 : Math.min(1, dt * 11));
    animHero(m, dt, Math.hypot(p.x - o.x, p.tz - o.z) > .06 ? p.sp : Math.min(p.sp, .4), p.air, false, { flap: p.flap }); NET.pose(m, p.move); mountPal(p, dt); { const w = p.v || p.move === 'sit' ? 1 : sizeOf(p.fz); if (m.scale.x !== w) m.scale.setScalar(Math.abs(m.scale.x - w) < .01 ? w : m.scale.x + (w - m.scale.x) * Math.min(1, dt * 5)); if (p.fz > 2) fizzFx(p.fz, o.x, o.y, o.z); } if (p.flap && Math.random() < .12) burst(o.x, o.y + .8, o.z, LOOK.wingColour[p.look.wingColour], 1, 1);
    if (hideDraw(p)) return;
    if (p.trail && p.sp > 3 && Math.random() < .35) burst(o.x, o.y + .5, o.z, pick(TRAILS[p.trail]), 1, .8);
    if (p.bub && (p.bt -= dt) < 0) NET.unbubble(p);
    if (p.pm) animCritter(p.pm, dt, p.sp > .5);
    if (p.lm) { const l = p.lp, a = p.r + PI / 2; const t = k === 1 ? 1 : Math.min(1, dt * 5); l.x += (o.x + Math.sin(a) * 1.25 - l.x) * t; l.y += (o.y + 1.75 + Math.sin(clock * 2.4 + 1) * .16 - l.y) * t; l.z += (o.z + Math.cos(a) * 1.25 - l.z) * t; p.lm.position.copy(l); p.lm.rotation.y = m.rotation.y; animHero(p.lm, dt, 0, true, false, { flap: 1 }); }
    if (p.fight && !foes.some(f => f.m.visible && Math.hypot(f.m.position.x - p.x, f.m.position.z - p.tz + (p.big ? 6.4 : 4.6)) < 3)) { if (!p.mud) { p.mud = makeMuddle(Z.id === 'bakery' ? 'sugar' : MUD[Z.id] ? Z.id : 'wood', p.big); scene.add(p.mud); } p.mud.position.set(p.x, p.y, p.tz - (p.big ? 6.4 : 4.6)); animMuddle(p.mud, dt); } else NET.unmud(p);
  },
  tick(dt) {
    if (playing && !slide && NET.moveT > 0) { NET.moveT -= dt; if (me.sp > 1 || me.air > 0) NET.moveT = 0; NET.pose(hero, NET.moveT > 0 ? NET.move : ''); }
    if (!NET.code) return; const now = Date.now();
    if (now > NET.dialT) { NET.dialT = now + 5000 + Math.random() * 1500; NET.dial(); for (const c of [...NET.conns]) if (now - c.last > 16000) { NET.conns.delete(c); try { c.close(); } catch { } const p = NET.pals.get(c.uid); if (p && p.c === c) NET.drop(p); } }
    if (NET.pals.size && now > NET.sendT) {
      const m = { k: 'p', z: playing ? Z.id : '', h: Z.id === 'house' ? houseOf || NET.uid : undefined, d: disguise || undefined, v: rideFlag(), u: fizz && !hs ? fizz.n : 0, x: +me.p.x.toFixed(2), y: +me.p.y.toFixed(2), w: +me.p.z.toFixed(2), r: +(me.yaw % (PI * 2)).toFixed(2), s: +me.sp.toFixed(1), a: me.air > .06 ? 1 : 0, f: flying ? 1 : 0, l: slide ? 1 : 0, e: NET.moveT > 0 ? NET.move : '', g: NET.fight }, s = JSON.stringify(m); if (s !== NET.lastP || now - NET.lastSent > 900) { NET.lastP = s; NET.lastSent = now; NET.send(m); } NET.sendT = now + 110;
      const h = JSON.stringify(NET.hello()); if (h !== NET.sent && !(view && busy)) { NET.sent = h; NET.send(NET.hello()); const b = blooms(); if (NET.had !== undefined && b > NET.had) NET.send({ k: 'blossom', n: b }); NET.had = b; }
    }
    for (const p of [...NET.pals.values()]) NET.draw(p, dt);
  },
  // ---------- buttons and pages ----------
  zname: p => p.z === 'house' ? p.hs === NET.uid ? 'your treehouse' : p.hs === p.uid ? 'their own treehouse' : `${homes[p.hs]?.n || 'a friend'}'s treehouse` : ZI[p.z].name.replace(/^The/, 'the'),
  place: p => p.slide ? 'on the Whizzer' : p.fight ? 'untangling a Muddle' : p.z ? NET.zname(p).replace(/^the /, '').replace(/,.*/, '') : 'getting ready',
  chips() { const L = NET.live(); $('chips').innerHTML = L.map(p => `<button data-u="${esc(p.uid)}"><i style="background:${p.col}"></i><b>${esc(p.name)}</b> ${esc(NET.place(p))}</button>`).join(''); $('chips').querySelectorAll('button').forEach(b => b.onclick = () => { if (!busy) NET.friend(b.dataset.u); }); $('friends').classList.toggle('on', L.length > 0); const s = $('netState'); if (s) s.textContent = NET.status(); },
  status: () => ({ off: 'Not playing together yet.', linking: 'Looking for the others...', on: NET.live().length ? `${NET.live().length + 1} of you are playing: ${[SV.name, ...NET.live().map(p => p.name)].join(', ')}.` : 'Ready. Nobody else is here yet.', failed: 'Could not link up. Check the Wi-Fi. It will keep trying.' }[NET.state]),
  async menu() { if (busy || !playing || slide) return; if (hs) return hideMenu(); if (!NET.live().length) return withPanel(NET.page); const i = await talk('', 'What would you like to do?', ['Say something', 'Hide and seek', 'Race to the top', 'Family code', 'Close']); if (i === 0) return NET.sayMenu(); if (i === 1) return hideInvite(); if (i === 2) return NET.race(); if (i === 3) return withPanel(NET.page); },
  async sayMenu() { if (busy) return; const i = await talk('', 'What would you like to say?', [...SAYS, 'Never mind']); if (i >= SAYS.length) return; NET.send({ k: 'say', i }); if (MOVES[i]) { NET.move = MOVES[i]; NET.moveT = 5; } toast(`You: ${SAYS[i]}`); },
  async friend(u) { const p = NET.pals.get(u); if (!p) return; if (hs) return hideMenu(); const o = [['Fly to them', () => NET.visit(u)], ['Say something', NET.sayMenu], ['Close', () => { }]]; if (NET.canHelp(p)) o.unshift(['Send a sparkle', () => NET.spark(p)]); const i = await talk(p.name, `${p.name} is ${/^(on|untangling|getting)/.test(NET.place(p)) ? '' : 'in '}${p.z && !p.slide && !p.fight ? NET.zname(p) : NET.place(p)}. ${p.blooms} of 4 wish-blossoms found.`, o.map(x => x[0])); await o[i][1](); },
  canGo: z => z === 'names' ? SV.q >= 21 && SV.sg >= 39 : z === 'under' ? SV.q >= 21 && SV.sg >= 32 : z === 'lost' ? SV.q >= 21 && SV.sg >= 16 : z === 'house' || SV.q >= ({ sugar: 6, snow: 10, isles: 13, moon: 16, bay: 6, giant: 6, dino: 6, clock: 6, reef: 6, dragon: 6 }[z] || (ZI[z].room !== undefined ? 4 : 0)),
  async visit(u) {
    const p = NET.pals.get(u); if (!p || !p.z || p.slide) return toast('You cannot reach them just now.'); if (race) return toast('Finish your race first!'); if (hs) return toast('No peeking! You are playing hide and seek.'); if (!NET.canGo(p.z)) return talk('', `${p.name} is in ${ZI[p.z].name.replace(/^The/, 'the')}. Your own story has not opened that door yet. Keep going, or ask ${p.name} to come and help you!`);
    if (p.z === 'house') { if (p.hs !== NET.uid && !homes[p.hs]) return toast('You cannot reach them just now.'); seat = null; await goHouse(p.hs); }
    if (Z.id !== p.z) await travel(p.z); if (p.z !== Z.id) return; if (Z.id === 'snow' && SV.q === 11) return toast('You need to cross the pond yourself first.'); // no skipping the puzzle
    let x = p.x - Math.sin(p.r) * 1.3, z = p.tz - Math.cos(p.r) * 1.3; const [f0] = floorAt(x, z, p.y), [f1] = floorAt(p.x, p.tz, p.y); let y = f0; if (Math.abs(f0 - f1) > .8 || Z.solids.some(s => Math.hypot(s.x - x, s.z - z) < s.r + .4 && p.y < s.top)) { x = p.x; z = p.tz; y = f1; } if (p.y - y > 9 || Z.kill !== undefined && y < Z.kill + 1) return toast(`${p.name} is flying. Look up!`); place(x, y + .05, z); burst(me.p.x, me.p.y + 1, me.p.z, '#ffe066', 40, 5);
  },
  link: () => location.href.split('#')[0] + '#family=' + NET.code,
  async page() { while (true) { // returns true when the whole menu should close
    const on = !!NET.code, L = NET.live(), p = panel(`<div class="top"><h2>Play together</h2><button class="btn go" data-v="x">Close</button></div>` + (!on ? `<p>Play in the same Tree as your family, each on your own device.</p><div class="item"><div><h3>Start a family</h3><p>Do this on one device only.</p></div><button class="btn go" data-v="make">Make a code</button></div><div class="item"><div style="flex:1"><h3>Join your family</h3><p>Type the code from the other device.</p><input id="fam" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="otter-lantern-maple-47" aria-label="Family code"></div><button class="btn go" data-v="join">Join</button></div><p class="dim">You only do this once. Only people with the code can join, and there is no typing to one another, only ready-made phrases.</p>`
      : `<div class="item"><div><h3>Your family code</h3><p class="code">${esc(NET.code)}</p><p>Type this on the other devices. Keep it in the family.</p></div><button class="btn" data-v="copy">Copy a link</button></div><p class="q" id="netState">${esc(NET.status())}</p>${L.map(p => `<div class="item"><div><h3 style="color:${p.col}">${esc(p.name)}</h3><p>${esc(NET.place(p))}</p></div><button class="btn" data-v="go:${esc(p.uid)}">Fly to them</button></div>`).join('')}<ul class="steps"><li>Tap a name on the left of the screen to fly to them.</li><li>Tap the speech button to say something, wave, dance, start a race or play hide and seek.</li><li>Set riddles and hide treasure for each other at the board near the foot of the Tree.</li><li>Visit each other's treehouses through the little round door at the foot of the Tree.</li><li>Stand near someone who is untangling a Muddle to send them a sparkle.</li><li>Your story and petals are your own. Nobody can get ahead of you or spoil your puzzles.</li></ul><div class="row"><button class="btn" data-v="leave">Stop playing together</button></div>`), 'wide'), v = await click(p, 'button');
    if (v === 'x') return false; if (v === 'make') NET.use(NET.make()); if (v === 'leave') NET.use(''); if (v === 'join') { const c = NET.clean(p.querySelector('#fam').value); if (NET.ok(c)) NET.use(c); else toast('A code is three words and a number, such as otter-lantern-maple-47.', 4500); } if (v === 'copy') try { await navigator.clipboard.writeText(NET.link()); toast('Link copied. Open it on the other devices.'); } catch { toast('Type the code on the other device instead.'); } if (String(v).startsWith('go:')) { const u = v.slice(3); setTimeout(() => NET.visit(u), 60); return true; }
  } },
};
// ---------- the pieces on the page ----------
{ const c = document.createElement('div'); c.id = 'chips'; $('hud').append(c); const f = document.createElement('button'); f.id = 'friends'; f.className = 'pad2'; f.setAttribute('aria-label', 'Play together'); f.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-6 5v-5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/></svg>'; f.onclick = () => NET.menu(); $('hud').append(f); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && NET.code && NET.peer) { if (NET.peer.destroyed) NET.open(NET.slot); else if (NET.peer.disconnected) try { NET.peer.reconnect(); } catch { NET.open(NET.slot); } } });
addEventListener('pagehide', () => { for (const c of NET.conns) try { c.close(); } catch { } if (NET.peer) try { NET.peer.destroy(); } catch { } });
addEventListener('pageshow', e => { if (e.persisted && NET.code) NET.open(NET.slot || 1); });
{ let c = store.get('cloudtop-family') || ''; const h = NET.clean((location.hash.match(/family=([^&]+)/) || [])[1]); if (NET.ok(h)) { c = h; history.replaceState(null, '', location.pathname + location.search); } if (NET.ok(c)) NET.use(c); }
