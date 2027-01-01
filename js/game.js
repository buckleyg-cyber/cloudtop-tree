// The game: saving, sound, controls, flying, quests, Muddles, puzzles and menus.
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), wait = ms => new Promise(r => setTimeout(r, ms));
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[R(0, a.length - 1)], shuffle = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = R(0, --i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const V = (x, y, z) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), KEY = 'cloudtop-save-1';
const fresh = () => ({ v: 1, name: '', look: { ...DEFAULT_LOOK }, pal: null, q: 0, zone: 'tree', coins: 0, own: ['flower'], trail: '', finds: [], acorns: [], jars: [], floors: 0, level: 1, rate: { maths: 0, english: 0, world: 0 }, best: 0, dash: 0, race: 0, bells: 0, read: false, mute: false, run: false, at: null, home: null, places: [], fav: {}, tales: [], pet: '', job: null, stamps: 0, pets: {}, egg: 0, derby: 0, g: 0, gc: [], gp: 0, gb: [], seas: {}, sdone: [], mk: null, tf: [], lt: null, bag: {}, pown: [], shopped: 0, sg: 0, sp: [], sc: {}, so: null, soTold: 0, mem: {}, qn: 0, wk: null, wk0: null, re: null, told: [], magic: [], spells: [], wish: {}, tr: {}, spook: 1, spa: 0, dark: 0 });
const kindOf = v => Array.isArray(v) ? 'list' : typeof v, sound = s => { const f = fresh(), o = {}; for (const k in s) if (!(k in f) || f[k] === null || s[k] !== null && kindOf(s[k]) === kindOf(f[k]) && (typeof s[k] !== 'number' || isFinite(s[k]))) o[k] = s[k]; return { ...f, ...o }; }; // leave out anything that has been damaged
const readSave = k => { try { const s = JSON.parse(localStorage.getItem(k)); return s && s.v === 1 && typeof s.q === 'number' ? s : null; } catch { return null; } };
let SV = fresh(), hasSave = false; { const s = readSave(KEY) || readSave(KEY + '-bak'); if (s) { SV = sound(s); hasSave = true; } } // there is a second copy, in case the first is lost
let bakT = 0; const save = () => { try { const t = JSON.stringify(SV); localStorage.setItem(KEY, t); if (playing && Date.now() - bakT > 9e4) { bakT = Date.now(); localStorage.setItem(KEY + '-bak', t); } } catch { if (playing && !save.bad) { save.bad = 1; setTimeout(() => toast('This device is not letting the game save. Ask a grown-up to turn off Private Browsing, or to free some space.', 9000), 600); } } hud(); };

// ---------- sound ----------
let AC = null, noteAt = 0;
const wake = () => { try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { } };
addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
function tone(f, d = .25, v = .12, type = 'triangle', when = 0, to) { if (!AC || SV.mute) return; const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .05); }
const sfx = { get: () => { tone(880, .15); tone(1320, .25, .1, 'triangle', .07); }, yes: () => [523, 659, 784].forEach((f, i) => tone(f, .3, .1, 'triangle', i * .08)), no: () => tone(220, .4, .1, 'sine', 0, 160), jump: () => tone(300, .16, .06, 'sine', 0, 520), win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .5, .1, 'triangle', i * .12)), chime: () => [1319, 1568, 2093].forEach((f, i) => tone(f, .5, .05, 'sine', i * .07)), flap: () => tone(240, .1, .025, 'sine', 0, 420), boing: () => tone(180, .4, .14, 'sine', 0, 760), knock: () => [0, .16, .32].forEach(t => tone(150, .09, .2, 'square', t, 90)), zap: () => tone(700, .3, .1, 'sawtooth', 0, 180), page: () => tone(1500, .08, .03, 'sine') };

// ---------- renderer ----------
const canvas = $('view'), rd = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let dpr = Math.min(devicePixelRatio || 1, 1.75); rd.setPixelRatio(dpr); rd.shadowMap.enabled = true; rd.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(55, 1, .1, 500), hemi = new T.HemisphereLight(), sun = new T.DirectionalLight(); scene.add(hemi, sun, sun.target, cam);
sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
let fovKick = 0, split = false; // true while a side panel shares the screen
function resize() { const w = innerWidth, h = innerHeight; rd.setSize(w, h, false); cam.aspect = w / h; cam.fov = (w < h ? 66 : 55) + fovKick; if (split) w > h ? cam.setViewOffset(w, h, Math.min(w * .25, 290), 0, w, h) : cam.setViewOffset(w, h, 0, h * .27, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); }
addEventListener('resize', resize); const setSplit = v => { split = v; resize(); };

// ---------- state ----------
let Z = null, hero = null, pal = null, busy = 0, playing = false, npcs = [], items = [], foes = [], view = null, casting = 0, slide = null, race = null, party = 0, clock = 0, marker, wings = 1, flying = false;
const me = { p: V(0, 0, 33), vy: 0, yaw: PI, air: 0, sp: 0, safe: V(0, 0, 33) }, pp3 = V(0, 0, 0); let camYaw = 0, camPitch = .3, camDist = 8.5, camHold = 0;
const blob = new T.Mesh(new T.CircleGeometry(.5, 20).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#2a0a2a', transparent: true, opacity: .28, depthWrite: false })); scene.add(blob);

// particles
const PN = 260, pg = new T.BufferGeometry(), pp = new Float32Array(PN * 3).fill(-999), pc = new Float32Array(PN * 3), pv = Array.from({ length: PN }, () => ({ v: V(0, 0, 0), t: 0 })); let pi = 0;
pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('color', new T.BufferAttribute(pc, 3)); const parts = new T.Points(pg, new T.PointsMaterial({ size: .36, map: dotTex, vertexColors: true, transparent: true, depthWrite: false })); parts.frustumCulled = false; scene.add(parts);
function burst(x, y, z, col, n = 18, s = 4) { const c = new T.Color(col); for (let i = 0; i < n; i++) { const k = pi = (pi + 1) % PN; pp.set([x, y, z], k * 3); pc.set([c.r, c.g, c.b], k * 3); pv[k].t = .5 + Math.random() * .6; pv[k].v.set(Math.random() - .5, Math.random() * .8, Math.random() - .5).multiplyScalar(s * 1.6); } pg.attributes.color.needsUpdate = true; }

// ---------- talking, panels and reading aloud ----------
const talker = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window ? speechSynthesis : null;
function speak(t) { if (!talker) return; try { talker.cancel(); const u = new SpeechSynthesisUtterance(String(t).replace(/_+/g, ' blank ').replace(/−/g, ' minus ').replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/(\d+)\/(\d+)/g, '$1 over $2')); u.lang = 'en-GB'; u.rate = .92; const v = talker.getVoices().find(v => /en.GB/i.test(v.lang)); if (v) u.voice = v; talker.speak(u); } catch { } }
const hush = () => { try { talker?.cancel(); } catch { } }, HEAR = talker ? '<button class="hear" data-hear type="button">Read it to me</button>' : '';
let toastT; function toast(m, ms = 2800) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
const mine = t => t.replace(/PLAYER/g, SV.name || 'little fairy').replace(/PAL/g, SV.pal ? SV.pal.name : 'your friend');
function talk(name, text, opts = ['Next'], book = false) {
  text = mine(text); busy++; release(); return new Promise(res => {
    const s = $('say'); s.className = book ? 'book' : ''; s.innerHTML = `${name ? `<h3>${esc(name)}</h3>` : ''}<p>${esc(text)}</p><div class="row">${HEAR}${opts.map((o, i) => `<button class="btn ${i === 0 ? 'go' : ''}" data-o>${esc(mine(o))}</button>`).join('')}</div>`; s.hidden = false; s.scrollTop = 0; sfx.page(); if (SV.read) speak(text);
    const bs = [...s.querySelectorAll('[data-o]')], h = s.querySelector('[data-hear]'), done = i => { removeEventListener('keydown', key); hush(); s.hidden = true; busy--; res(i); }, key = e => { if (e.repeat) return; if (opts.length === 1 && (e.key === 'Enter' || e.key === ' ' || e.key === 'e')) { e.preventDefault(); done(0); } else if (+e.key > 0 && +e.key <= opts.length) done(+e.key - 1); };
    if (h) h.onclick = () => speak(text); bs.forEach((b, i) => b.onclick = () => done(i)); setTimeout(() => s.hidden || addEventListener('keydown', key), 120);
  });
}
const says = async (n, ...l) => { for (const t of l) await talk(n, t); }, book = async l => { for (const t of l) await talk('', t, ['Turn the page'], true); };
function panel(html, cls = '') { const p = $('panel'); p.className = cls; p.innerHTML = html; p.hidden = false; p.scrollTop = 0; return p; }
async function withPanel(fn, sp = false) { busy++; release(); if (sp) setSplit(true); $('hud').hidden = true; try { return await fn(); } finally { $('panel').hidden = true; if (sp) setSplit(false); $('hud').hidden = false; busy--; } }
const click = (p, sel) => new Promise(r => p.querySelectorAll(sel).forEach((b, i) => b.addEventListener('click', () => r(b.dataset.v ?? i), { once: true })));
async function fadeTo(fn) { $('fade').classList.add('on'); await wait(380); await fn(); await wait(80); $('fade').classList.remove('on'); }
const wingMax = () => Z?.info.swim ? 30 : .75 + .32 * Math.min(6, (SV.q > 2 ? 1 : 0) + blooms()), blooms = () => [9, 12, 15, 19].filter(n => SV.q > n).length;
function hud() { $('who').textContent = SV.name; $('lvl').textContent = blooms(); $('coins').textContent = SV.coins; $('xp').firstElementChild.style.width = blooms() * 25 + '%'; const g = goal(); $('goalText').textContent = g ? g.text : 'Explore as you please. There are clues for the golden acorns in the acorn menu.'; $('arrow').style.display = g && g.at ? '' : 'none'; $('goal').classList.toggle('swap', !!Z && playing && canSwap()); }
const coins = n => { SV.coins += n; save(); };

// ---------- asking questions ----------
const LEVELS = [['Seedling', 'Adding, taking away and easy spellings. About Years 1 and 2.'], ['Blossom', 'Times tables, fractions and tricky spellings. About Years 3 and 4.'], ['Starlight', 'Bigger numbers and harder words. Year 5 and up.']];
const run4 = { maths: 0, english: 0, world: 0 };
function nextQ(area, tier) { const l = clamp(SV.level + (tier === 2 ? 1 : 0) + (SV.rate[area] || 0), Math.max(0, SV.level - 1), Math.min(3, SV.level + 1)); return QB.make(area, l, tier === 0); }
function adapt(area, ok) { run4[area] = ok ? Math.max(1, run4[area] + 1) : Math.min(-1, run4[area] - 1); if (run4[area] >= 6) { SV.rate[area] = Math.min(1, SV.rate[area] + 1); run4[area] = 0; } if (run4[area] <= -2) { SV.rate[area] = Math.max(-1, SV.rate[area] - 1); run4[area] = 0; } }
function ask(box, q, o = {}) {
  if (q.kind) return askPlay(box, q, o); ask.solve = null;
  return new Promise(res => {
    const opts = shuffle([q.a, ...q.wrong]); let done = false, tried = 0, hinted = 0;
    box.innerHTML = `<p class="dim">${esc(q.topic || '')}</p><p class="q">${esc(q.q)}</p>${q.pic || ''}<div class="opts">${opts.map(a => `<button class="btn">${esc(a)}</button>`).join('')}</div><div class="row" style="justify-content:flex-start">${HEAR}${o.hints ? `<button class="btn" data-hint>Ask ${esc(SV.pal.name)} to help (${o.hints} left)</button>` : ''}</div><div data-why></div>`; box.style.cssText = 'display:grid;gap:12px';
    const bs = [...box.querySelectorAll('.opts .btn')], w = box.querySelector('[data-why]'), said = (q.say || q.q) + '. ' + opts.join(', or ') + '?'; if (SV.read) speak(said); const hr = box.querySelector('[data-hear]'); if (hr) hr.onclick = () => speak(said);
    const end = i => {
      if (done || bs[i].disabled) return; const ok = opts[i] === q.a;
      if (!ok && !tried) { tried = 1; sfx.no(); bs[i].classList.add('no'); bs[i].disabled = true; w.innerHTML = '<div class="why bad"><b>Not that one. Have another go.</b>You are allowed two tries at every question.</div>'; w.scrollIntoView({ block: 'nearest' }); return; }
      done = true; removeEventListener('keydown', key); hush(); ok ? sfx.yes() : sfx.no(); bs.forEach((b, k) => { b.disabled = true; if (opts[k] === q.a) b.classList.add('yes'); else if (k === i) b.classList.add('no'); }); box.querySelector('[data-hint]')?.remove();
      w.innerHTML = `<div class="why ${ok ? '' : 'bad'}"><b>${ok ? pick(['Yes!', 'Exactly right.', 'You got it.', 'Clever wings.']) : `Good try. The answer is ${esc(q.a)}.`}</b>${esc(q.why || '')}</div><div class="row" style="margin-top:12px"><button class="btn go">Carry on</button></div>`; if (SV.read && !ok) speak('The answer is ' + q.a + '. ' + (q.why || ''));
      const b = w.querySelector('button'); b.onclick = () => { hush(); res({ ok, tried, hinted }); }; setTimeout(() => { b.focus({ preventScroll: true }); w.scrollIntoView({ block: 'nearest' }); }, 150);
    }, key = e => { if (+e.key > 0 && +e.key <= opts.length) end(+e.key - 1); };
    setTimeout(() => done || addEventListener('keydown', key), 150); bs.forEach((b, i) => b.onclick = () => end(i));
    const h = box.querySelector('[data-hint]'); if (h) h.onclick = () => { hinted = 1; sfx.chime(); h.remove(); let n = opts.length > 3 ? 2 : 1; bs.forEach((b, i) => { if (n && opts[i] !== q.a && !b.disabled) { b.style.visibility = 'hidden'; b.disabled = true; n--; } }); };
  });
}
const quiz = (title, areas, tier = 1) => withPanel(async () => { let n = 0; for (let i = 0; i < areas.length; i++) { const p = panel(`<div class="top"><h2>${title}</h2><b>${i + 1} of ${areas.length}</b></div><div></div>`, 'wide quiz'), r = await ask(p.lastChild, nextQ(areas[i], tier)); adapt(areas[i], r.ok && !r.tried); if (r.ok) n++; } return n; });
async function pickLevel(first) { await withPanel(async () => { const p = panel(`<h2>How tricky should the magic be?</h2><p class="dim">You can change this whenever you like, in the acorn menu.</p><div class="list">${LEVELS.map((l, i) => `<div class="item"><div><h3>${l[0]}</h3><p>${l[1]}</p></div><button class="btn ${SV.level === i ? 'go' : ''}" data-v="${i}">Choose</button></div>`).join('')}</div>${talker ? `<div class="item"><div><h3>Read everything aloud</h3><p>A voice reads the story and the questions.</p></div><button class="btn" data-r>${SV.read ? 'On' : 'Off'}</button></div>` : ''}`, 'wide'); const r = p.querySelector('[data-r]'); if (r) r.onclick = () => { SV.read = !SV.read; r.textContent = SV.read ? 'On' : 'Off'; if (SV.read) speak('I will read to you.'); else hush(); }; SV.level = +await click(p, '[data-v]'); SV.rate = { maths: 0, english: 0, world: 0 }; save(); }); }

// ---------- untangling Muddles ----------
const SPELLS = [['Twinkle', 'A quick question. Pulls 1 thread.', '#8ff0c8'], ['Sparkle', 'A trickier question. Pulls 2 threads.', '#ffe066'], ['Starburst', 'A hard one. Pulls 3 threads.', '#ff8fc0']];
async function untangle(f, mesh) {
  if (f.intro) await says(f.name, ...f.intro);
  try { return await withPanel(async () => {
    npcs.forEach(n => n.m.visible = false); const big = f.big ? 6.4 : 4.6, fy = f.y ?? Z.top(f.x, f.z), d = V(0, 0, 1); if (Z.room) d.set(0, 0, 1);
    mesh.position.set(f.x, fy, f.z); me.p.set(f.x + d.x * big, 0, f.z + d.z * big); me.p.y = Z.room ? 0 : Z.top(me.p.x, me.p.z); me.vy = 0; me.air = 0; me.yaw = PI; mesh.rotation.y = 0; pp3.set(me.p.x - 1.2, me.p.y + 1.6, me.p.z + .4);
    const mid = V(f.x, fy + (f.big ? 2 : 1.4), f.z + big / 2), cd = f.big ? 13 : 8.6, sides = [1, -1].map(s => V(mid.x + s * cd * .86, mid.y + 2.4, mid.z + 4.4)), blocked = c => Z.solids.filter(s => segD(s.x, s.z, [c.x, c.z], [mid.x, mid.z]) < s.r + 1.3).length; view = { pos: blocked(sides[0]) <= blocked(sides[1]) ? sides[0] : sides[1], at: mid };
    NET.fight = { i: ++NET.fights, b: f.big ? 1 : 0 }; NET.aid = []; const maxH = 5; let hp = f.hp, h = maxH, hints = SV.pal ? 3 : 0, chain = 0, msg = f.tip || 'Pick a spell. Stronger spells ask harder questions.', n = R(0, 2);
    const p = panel('<div class="top"></div><div data-b></div>'), top = p.firstChild, body = p.lastChild;
    const bars = () => top.innerHTML = `<div><h3>${esc(f.name)}</h3><div class="pips foe" aria-label="${hp} threads left">${Array.from({ length: f.hp }, (_, i) => `<i class="${i < hp ? 'on' : ''}"></i>`).join('')}</div></div><div><h3>${esc(SV.name)}</h3><div class="pips me" aria-label="${h} hearts left">${Array.from({ length: maxH }, (_, i) => `<i class="${i < h ? 'on' : ''}"></i>`).join('')}</div></div>`;
    const hit = async (dmg, col) => { casting = .5; sfx.zap(); const a = V(me.p.x, me.p.y + 1.6, me.p.z), b = V(f.x, fy + (f.big ? 2.4 : 1.4), f.z), orb = new T.Mesh(G.ico, new T.MeshBasicMaterial({ color: col })); orb.scale.setScalar(.35 + dmg * .16); scene.add(orb); for (let i = 0; i <= 14; i++) { orb.position.lerpVectors(a, b, i / 14); orb.position.y += Math.sin(i / 14 * PI) * 1.2; burst(orb.position.x, orb.position.y, orb.position.z, col, 2, 1); await wait(24); } scene.remove(orb); burst(b.x, b.y, b.z, col, 30, 6); hp = Math.max(0, hp - dmg); mesh.scale.setScalar((f.big ? 1.75 : 1) * (.62 + .38 * hp / f.hp)); bars(); };
    while (hp > 0 && h > 0) {
      while (NET.aid.length && hp > 0) { const a = NET.aid.shift(); await hit(1, a.col); msg = `${a.name} sent you a sparkle! It pulled out a thread.`; } if (hp <= 0) break;
      const area = f.area || ['maths', 'english', 'world'][n++ % 3]; bars();
      body.innerHTML = `<p class="q">${esc(mine(msg))}</p><p class="dim" style="margin:8px 0 12px">This tangle is made of ${{ maths: 'numbers', english: 'words', world: 'facts' }[area]}.</p><div class="spells">${SPELLS.map(s => `<button class="btn"><em style="background:${s[2]}"></em><span>${s[0]}</span><small>${s[1]}</small></button>`).join('')}</div>${f.fixed ? '' : '<div class="row" style="margin-top:12px"><button class="btn" data-v="run">Fly away</button></div>'}`; body.style.cssText = ''; p.scrollTop = 0;
      const s = await click(body, 'button'); if (s === 'run') { view = null; mesh.scale.setScalar(f.big ? 1.75 : 1); return null; }
      const r = await ask(body, nextQ(area, +s), { hints }); hints -= r.hinted; adapt(area, r.ok && !r.tried); body.innerHTML = '';
      if (r.ok) { chain++; await hit(+s + 1, SPELLS[s][2]); msg = pick(['A loop comes loose!', 'It wobbles and shrinks.', 'It looks much less cross.']); if (chain % 3 === 0 && hp > 0 && SV.pal) { sfx.chime(); await wait(400); await hit(2, SV.pal.col); msg = 'Three in a row! PAL swoops in and tugs out two more threads.'; } }
      else { chain = 0; h--; burst(me.p.x, me.p.y + 1.3, me.p.z, '#ff7ab0', 20); msg = pick(['It bounces at you. Bonk! Try again.', 'You get a bit tangled. Shake it off.']); }
      save();
    }
    bars(); view = null; $('panel').hidden = true;
    if (hp <= 0) { sfx.win(); for (const c of FLOWERS) burst(f.x, fy + 1.5, f.z, c, 24, 8); mesh.visible = false; mesh.userData.gone = 1; coins(f.coins || 6); toast(`Untangled! It was only a pile of wool and butterflies. You find ${f.coins || 6} petals.`, 3600); return true; }
    mesh.scale.setScalar(f.big ? 1.75 : 1); await talk('', 'You are all in knots, so you flutter back to untangle yourself. Nothing is lost. Have a rest, then try again.', ['Ready']); if (SV.level > 0 && await talk('', 'Would you like the questions to be a bit easier?', ['No, I can do it', 'Yes please']) === 1) { SV.level--; save(); } return false;
  }, true); } finally { NET.fight = null; view = null; npcs.forEach(n => n.m.visible = true); }
}

// ---------- how you look ----------
// frees the graphics memory of something that has been taken away
function bin(o) { if (!o) return; o.parent?.remove(o); o.traverse(c => { if (c.geometry && !c.isSprite && !Object.values(G).includes(c.geometry)) c.geometry.dispose(); const u = c.userData.face; for (const m of [c.material, ...(u ? [u[1], u[2]] : [])]) if (m?.map && m.map !== dotTex && m.map !== haloTex) { m.map.dispose(); m.dispose(); } }); }
// When something gets between the camera and your fairy, her shape glows through it, so she can never be lost from sight.
const ghostMat = new T.MeshBasicMaterial({ color: '#ff9ccb', fog: false, depthFunc: T.GreaterDepth, depthWrite: false });
ghostMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n mvPosition.xyz *= max(.05, 1. - .9 / length(mvPosition.xyz)); gl_Position = projectionMatrix * mvPosition;'); }; // only for things well in front of her
function addGhost(h) { const l = []; h.traverse(m => { if (m.isMesh && !m.material.transparent) l.push(m); }); for (const m of l) { const g = new T.Mesh(m.geometry, ghostMat); g.renderOrder = 1; m.renderOrder = 2; m.add(g); } }
function rebuild() { const o = hero; hero = makeHero({ ...SV.look, rainbow: SV.look.rainbow }); addGhost(hero); scene.add(hero); bin(o); bin(pal); pal = null; if (SV.pal) { pal = makeHero({ ...DEFAULT_LOOK, hair: SV.pal.hair, hairColour: SV.pal.hc, outfit: SV.pal.outfit, hat: '', ears: 1 }, { wingColour: SV.pal.col }); pal.scale.setScalar(.4); const gl = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: SV.pal.col, transparent: true, opacity: .45, depthWrite: false })); gl.scale.setScalar(4.4); gl.position.y = 1.2; pal.add(gl); scene.add(pal); } }
async function wardrobe(first) {
  await withPanel(async () => {
    const f = me.yaw, L = SV.look; view = { pos: V(me.p.x + Math.sin(f) * 4.4, me.p.y + 1.8, me.p.z + Math.cos(f) * 4.4), at: V(me.p.x, me.p.y + 1.2, me.p.z), fast: 1 };
    const sw = (k, label) => `<div><label>${label}</label><div class="sw" data-k="${k}">${LOOK[k].map((v, i) => v[0] === '#' ? `<button style="background:${v}" aria-label="${label} ${i + 1}" aria-pressed="${L[k] === i}"></button>` : `<button class="txt" aria-pressed="${L[k] === i}">${v}</button>`).join('')}</div></div>`, hats = SHOP.filter(s => s.slot === 'hat' && SV.own.includes(s.id)), tr = SHOP.filter(s => s.slot === 'trail' && SV.own.includes(s.id)), ho = SHOP.filter(s => s.slot === 'hold' && SV.own.includes(s.id)), rb = SHOP.filter(s => s.slot === 'wing' && SV.own.includes(s.id)).map(s => ({ ...s, n: wingNo(s.id) }));
    const p = panel(`<h2>${first ? 'Which fairy are you?' : 'Dressing up'}</h2><div><label for="nm">Your name</label><input id="nm" type="text" maxlength="14" autocomplete="off" placeholder="Type your name" value="${esc(SV.name)}"></div>${sw('wings', 'Wings')}${sw('wingColour', 'Wing colour')}${rb.length ? `<div><label>Special wings</label><div class="sw" data-rb>${[{ n: '', name: 'None' }, ...rb].map(s => `<button class="txt" data-v="${s.n}" aria-pressed="${(L.rainbow || '') === s.n}">${s.name}</button>`).join('')}</div></div>` : ''}${sw('clothes', 'Clothes')}${sw('outfit', 'Clothes colour')}${sw('hair', 'Hair')}${sw('hairColour', 'Hair colour')}${sw('skin', 'Skin')}${sw('eyes', 'Eyes')}${sw('ears', 'Ears')}${sw('extra', 'Extras')}<div><label>On your head</label><div class="sw" data-h>${[{ id: '', name: 'Nothing' }, ...hats].map(h => `<button class="txt" data-v="${h.id}" aria-pressed="${(L.hat || '') === h.id}">${h.name}</button>`).join('')}</div></div>${ho.length ? `<div><label>In your hand</label><div class="sw" data-ho>${[{ id: '', name: 'Nothing' }, ...ho].map(h => `<button class="txt" data-v="${h.id}" aria-pressed="${(L.hold || '') === h.id}">${h.name}</button>`).join('')}</div></div>` : ''}${tr.length ? `<div><label>Sparkle trail</label><div class="sw" data-t>${[{ id: '', name: 'None' }, ...tr].map(h => `<button class="txt" data-v="${h.id}" aria-pressed="${SV.trail === h.id}">${h.name}</button>`).join('')}</div></div>` : ''}<div class="row"><button class="btn" data-r>Surprise me</button><button class="btn" data-turn>Turn round</button><button class="btn go" data-ok>${first ? 'That is me' : 'Done'}</button></div>`);
    const press = (row, b) => { row.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); rebuild(); sfx.page(); };
    p.querySelectorAll('[data-k]').forEach(row => row.querySelectorAll('button').forEach((b, i) => b.onclick = () => { L[row.dataset.k] = i; press(row, b); }));
    for (const [s, fn] of [['[data-h]', v => L.hat = v], ['[data-t]', v => SV.trail = v], ['[data-rb]', v => L.rainbow = v], ['[data-ho]', v => L.hold = v]]) p.querySelectorAll(s + ' button').forEach(b => b.onclick = () => { fn(b.dataset.v); press(b.parentNode, b); });
    p.querySelector('[data-turn]').onclick = () => { me.yaw += PI; };
    p.querySelector('[data-r]').onclick = () => { for (const k in LOOK) { L[k] = R(0, LOOK[k].length - 1); p.querySelector(`[data-k=${k}]`).querySelectorAll('button').forEach((x, i) => x.setAttribute('aria-pressed', i === L[k])); } rebuild(); sfx.get(); };
    await new Promise(r => p.querySelector('[data-ok]').onclick = r); SV.name = $('nm').value.trim() || SV.name || 'Little Fairy'; $('nm').blur(); view = null; save();
  }, true);
}

// ---------- the story, step by step ----------
// Each step: [place, what to do, where the arrow points]
const at3 = (a, y) => ({ x: a[0], z: a[2], y: a[1] - .9 }), closest = l => l.length ? l.reduce((a, b) => dist(a) < dist(b) ? a : b) : null, dist = a => Math.hypot(a.x - me.p.x, (a.y ?? me.p.y) - me.p.y, a.z - me.p.z);
const left = () => closest(Z.finds.map((f, i) => SV.finds.includes(Z.id + i) ? null : at3(f)).filter(Boolean)), got = (id, n) => `${SV.finds.filter(f => f.startsWith(id)).length} of ${n}`;
const QUEST = [
  ['tree', 'Say hello to the hedgehog by the path', s => s.bristle], ['tree', () => `Collect the dewdrops (${got('tree', 5)})`, left], ['tree', 'Take the dewdrops back to Bristle', s => s.bristle],
  ['tree', 'Someone is stuck in a web, a little way up the tree', s => s.web], ['bakery', () => Z.id === 'bakery' ? 'Help the baker with his Muddle' : 'Knock on the orange door and go into the bakery', s => s.keeper], ['tree', 'Climb and fly to the very top of the tree', s => s.oriel],
  ['sugar', 'Find the baker in Sugarplum Hills', s => s.npc], ['sugar', () => `Bounce on the jellies to catch sugar stars (${got('sugar', 6)})`, left], ['sugar', 'Take the stars to Truffle and help with the recipe', s => s.npc], ['sugar', 'Untangle the Sticky Muddle', s => s.boss],
  ['snow', 'Find the snow fairy in Snowglobe Land', s => s.npc], ['snow', () => `Cross the pond. Only step on ${rule().say}`, s => s.shore], ['snow', 'Untangle the Frosty Muddle', s => s.boss],
  ['isles', 'Find the captain of the Butterfly Isles', s => s.npc], ['isles', () => race ? `Fly through the rings (${race.n} of 8)` : 'Fly the ring race', s => race ? at3(Z.rings[race.n]) : s.start], ['isles', 'Untangle the Windy Muddle', s => s.boss],
  ['moon', 'Find the old moth in the Moonpetal Garden', s => s.npc], ['moon', () => `Find the hiding glow-worms (${got('moon', 5)})`, left], ['moon', 'Play the moon bells', s => s.bells], ['moon', 'Find out who has been making the Muddles', s => s.boss],
  ['tree', 'Plant the four wish-blossoms at the foot of the tree', s => s.heart],
];
function goal() {
  if (!Z) return null; if (hs) return hideGoal(); if (Z.id === 'house') return { text: houseOf ? `Have a look round ${ZI.house.name}` : 'Your very own room', at: null }; if (cart) return { text: 'Hold on tight!', at: null }; if (race?.kind === 'derby') return derbyGoal(); const ms = missionStep(); const h = ms ? null : huntGoal() || treasureGoal() || (prefer && story() ? null : seasonGoal()); if (h) return h; const w = ms || prefer && story() ? null : wideGoal(); if (w) return w.at && Z.hh ? { ...w, real: w.at, at: onward(w.at) } : w; const q = ms || storyStep(); if (!q) return null; const text = typeof q[1] === 'function' ? q[1]() : q[1]; let at = null, t = text, real;
  if (q[0] === Z.id) at = q[2](Z.spots); else if (Z.id === 'tree') { at = ZI[q[0]].room !== undefined ? Z.spots[q[0]] : Z.spots.ladder; if (at === Z.spots.ladder) t = `Climb the ladder at the top to ${ZI[q[0]].name.replace(/^The/, 'the')}`; } else { at = Z.spots.exit; if (q[0] === 'tree' || !Z.room) t = Z.room ? 'Go outside' : 'Go back to the Tree'; }
  if (at && Z.id === 'tree' && at.y > me.p.y + 2.2 && !slide) { real = at; const y = me.air > 0 ? Math.max(Math.min(me.gy ?? 0, me.p.y), me.p.y - 3.2) : me.p.y, s = STEPS.find(s => s.top > y + .5); if (s && s.top < at.y + .5) at = { x: s.x, z: s.z, y: s.top }; }
  if (Z.hh && at) { real = at; at = onward(at); } return { text: t, at, real };
}
async function advance(q, msg) { SV.q = q; save(); refresh(); sfx.win(); burst(me.p.x, me.p.y + 1.5, me.p.z, '#ffe066', 40, 6); if (msg) toast(msg, 4000); }

const RUN = {
  async bristle() {
    const n = 'Bristle, Hedgehog Postman', q = SV.q;
    if (q === 0) { await says(n, `Mind the parcels! Oh, hello. New wings, are they? I can always tell. You keep looking over your shoulder.`, `This is the Cloudtop Tree. Fairies live all the way up it, behind the little doors. And at the very top, above the clouds, a different magic land comes to visit.`, `But something has gone wrong. The four wish-blossoms have been stolen, and without them the Tree is falling asleep. Everything is getting into a Muddle.`); await talk(n, `Your wings need a drink before they will work properly. Could you collect five dewdrops? Hold the wing button to flutter up to the high ones.`, ['I can do that']); return advance(1); }
    if (q === 1) return says(n, `Five dewdrops. They are big and blue and shiny. The arrow always points to the nearest one.`);
    if (q === 2) { await says(n, `Lovely. Sprinkle them on. One for each wing, and three for luck.`); burst(me.p.x, me.p.y + 1.4, me.p.z, '#9ff0ff', 60, 5); sfx.chime(); await says(n, `There! Now you can fly for longer. The blue bar shows how much flutter you have. It fills up when you land.`, `Shh. Can you hear that? Somebody small is calling for help, just up the tree.`); return advance(3, 'Your wings are stronger!'); }
    if (q >= 21) return says(n, `Best party we have ever had. I ate eleven buns. Do not tell Pip.`, `There are ${ACORNS} golden acorns hidden about, you know. You have found ${SV.acorns.length}. If you get stuck, there are clues in your acorn menu.`);
    return says(n, pick([`If you fall off, just hold the wing button and float. Everybody falls off. I do it on Tuesdays.`, `The basket lift takes you to any door you have already visited.`, `Golden acorns are hidden in every land. You have found ${SV.acorns.length} of ${ACORNS}.`]));
  },
  async web() {
    await talk('', 'A tiny fairy is stuck fast in a sticky web, upside down, with her arms folded.\n\n"I am not stuck," she says. "I am having a rest. But you could pull that thread if you like."', ['Pull the threads']);
    let n = await quiz('Undo the web', ['maths', 'english', 'maths'], 0); if (n < 2) n += await quiz('Nearly! One more thread', ['english'], 0); if (n < 2) { await talk('', 'The web springs back. "Nearly," says the tiny fairy. "Do try again. I am in no hurry. Well, a bit of a hurry."', ['I will try again']); return; }
    sfx.win(); burst(Z.spots.web.x, Z.spots.web.y + 1.5, Z.spots.web.z, '#ffffff', 60, 6); Z.spots.web.m.visible = false; SV.pal = { name: 'Pip', col: '#ffe48a', hair: 4, hc: 7, outfit: 3 }; pp3.set(Z.spots.web.x, Z.spots.web.y + 2, Z.spots.web.z); rebuild();
    await withPanel(async () => {
      const f = Math.atan2(me.p.x, me.p.z); const see = () => { view = { pos: V(me.p.x + Math.sin(f) * 4.4, me.p.y + 2.2, me.p.z + Math.cos(f) * 4.4), at: V(me.p.x, me.p.y + 1.6, me.p.z), fast: 1 }; me.yaw = f; }; see(); const cols = ['#ffe48a', '#ff9ccb', '#9ff0ff', '#c9a8ff', '#a4f0a0'];
      const p = panel(`<h2>Your tiny friend</h2><p>"Thank you. I live here now," she says, and sits on your shoulder.</p><div><label for="pn">What is her name?</label><input id="pn" type="text" maxlength="12" autocomplete="off" value="Tansy"></div><div><label>Her glow</label><div class="sw" data-c>${cols.map((c, i) => `<button style="background:${c}" data-v="${c}" aria-label="Glow ${i + 1}" aria-pressed="${!i}"></button>`).join('')}</div></div><div><label>Her hair</label><div class="sw" data-hh>${LOOK.hair.map((h, i) => `<button class="txt" data-v="${i}" aria-pressed="${i === 4}">${h}</button>`).join('')}</div></div><p class="dim">She can help with hard questions, and joins in when you get three right in a row.</p><div class="row"><button class="btn go" data-ok>Hello, you</button></div>`);
      for (const [s, fn] of [['[data-c]', v => SV.pal.col = v], ['[data-hh]', v => SV.pal.hair = +v]]) p.querySelectorAll(s + ' button').forEach(b => b.onclick = () => { fn(b.dataset.v); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); rebuild(); sfx.page(); });
      await new Promise(r => p.querySelector('[data-ok]').onclick = r); SV.pal.name = $('pn').value.trim() || 'Tansy'; $('pn').blur(); view = null;
    }, true); await says(SV.pal.name, `I saw who made that web. It was all lumpy and it had a face. It bounced off to the bakery. Come on!`); return advance(4);
  },
  async bakery() {
    const n = 'Pip Acornby, Baker';
    if (SV.q === 4) {
      await says(n, `Oh, help! Something has got into my flour. It has muddled the lot. I asked for buns and I got a hat!`);
      const ok = await untangle({ name: 'Floury Muddle', hp: 4, x: 0, z: -1.9, y: 0, area: 'maths', coins: 10, fixed: 0, intro: ['Blurble. Wurble. Three plus blue is Tuesday!'], tip: 'Every right answer pulls out a thread. Pick a spell to start.' }, foes[0].m); if (!ok) return; await says(n, `You did it! It was only wool all along. Have a floaty bun. It is hot.`, `If you want to know who took the wish-blossoms, ask Oriel. She lives at the very top and sees everything. Mostly she sees clouds.`); return advance(5);
    }
    if (await talk(n, `Welcome back! I have an order to get out. Help me with four sums and I will pay you in petals.`, ['Help Pip', 'Just looking']) === 0) { const k = await quiz("Pip's orders", ['maths', 'maths', 'maths', 'maths']); coins(k * 3); await says(n, k > 2 ? `Perfect! That is ${k * 3} petals for you, and one bun.` : `We got there in the end. ${k * 3} petals for you.`); }
  },
  async oriel() {
    const n = 'Oriel, Keeper of the Clouds', q = SV.q;
    if (q === 5) { await says(n, `You flew all the way up! Look down. No, do not look down. Look up.`, `See the hole in the cloud? The lands blow in and stop there, one at a time. Whoever took our wish-blossoms went up that ladder with a sack.`, `Four blossoms, four lands. I can hold each land still for you. Sugarplum Hills is up there now. I can smell it. Seashell Bay, the Giant's Garden and four more lands have stopped by as well, if you fancy a wander.`); await talk(n, `When you want to come home, look for the pink door. And if you want to get down quickly, try the Whizzer. It goes all the way through the middle of the Tree.`, ['Up the ladder, then']); return advance(6); }
    if (q >= 21) return says(n, `Every land is open to you now. Just climb the ladder and choose.`);
    return says(n, q < 6 ? `Hold on tight up here.` : `${blooms() || 'No'} ${blooms() === 1 ? 'blossom' : 'blossoms'} found so far. ${ZI[QUEST[q][0]].name} is waiting at the top of the ladder.`);
  },
  async ladder() {
    if (SV.q < 6) return says('', 'The ladder goes up into the cloud. Perhaps you should ask Oriel about it first.');
    const l = await pickLand(); if (l) return travel(l);
  },
  async truffle() {
    const n = 'Truffle, Rabbit Baker', q = SV.q;
    if (q === 6) { await says(n, `Do not lick the fence! Everybody licks the fence. I have only just mended it.`, `A boy with a big sack came past, crying. Where he walked, everything got sticky and cross, and now there is a Muddle sitting on my best hill.`, `I could bake something to unstick it. But I need six sugar stars, and they float up high. Jump on the jellies!`); return advance(7); }
    if (q === 7) return says(n, `Land right in the middle of a jelly and it will throw you up to the star. Six jellies, six stars.`);
    if (q === 8) { await says(n, `Six! Now, quick, the recipe. My ears are floury, so you will have to do the thinking.`); const k = await quiz("Truffle's recipe", ['maths', 'world', 'maths']); await says(n, k > 1 ? `Ooh, it is rising! Take it up the hill while it is still warm.` : `It is a funny shape. But it smells right. Take it up the hill.`); return advance(9); }
    return says(n, q === 9 ? `The Muddle is up at the end of the path. Be kind to it. It is only sticky.` : `My hill is clean again! Bounce all you like.`);
  },
  async bossSugar() { if (await untangle({ big: 1, name: 'The Sticky Muddle', hp: 7, x: Z.spots.boss.x, z: Z.spots.boss.z, coins: 20, intro: ['GLOOP. Mine. All mine. Sticky, sticky, mine.'] }, foes[0].m)) { await blossom(0, `Inside the wool is a flower made of pink light. PAL hugs it. It is much bigger than she is.`); await advance(10, 'The first wish-blossom! You can fly for longer.'); } },
  async lumi() {
    const n = 'Lumi, Snow Fairy', q = SV.q;
    if (q === 10) { await says(n, `Shh, not so loud. If you shout, it snows. IT ALWAYS SNOWS.\n\n(It snows.)`, `The boy with the sack? Yes, he walked over the pond. He was talking to himself. "Nobody asked me," he said. "Nobody ever does."`); await talk(n, `Your wings will freeze if you fly over the pond, so you must hop. The ice is fussy. Today it only holds up ${rule().say}. Anything else will sink!`, ['I will watch my step']); return advance(11); }
    if (q === 11) return says(n, `Only step on ${rule().say}. If you get wet, you will just pop back to the edge.`); return says(n, q === 12 ? `The Frosty Muddle is over on the far side. Wear a scarf.` : `It has not stopped snowing. It is lovely.`);
  },
  async bossSnow() { if (await untangle({ big: 1, name: 'The Frosty Muddle', hp: 8, x: Z.spots.boss.x, z: Z.spots.boss.z, coins: 24, intro: ['Brrrr! Go away! N-nobody is allowed to have fun without him!'] }, foes[0].m)) { await blossom(1, `A pale blue flower floats out of the snow. "Without who?" says PAL. "Fun without who?"`); await advance(13, 'Two wish-blossoms!'); } },
  async captain() {
    const n = 'Captain Ottoline', q = SV.q;
    if (q === 13) { await says(n, `Ahoy, small flier! Welcome to the Butterfly Isles. Do not worry about falling off. The wind always throws you back.`, `Nobody crosses to the far island until they have flown the Ring Race. That is the rule. I made it up myself.`); await talk(n, `Stand on the starting spot, then fly through all eight rings. There is no clock the first time.`, ['Aye aye, Captain']); return advance(14); }
    return says(n, q === 14 ? `The starting spot is just behind me. Follow the arrow from ring to ring.` : q === 15 ? `Over the little clouds behind the island. That Muddle has been blowing my hat off all week.` : `Fancy another go at the rings? ${SV.race ? `Your best time is ${SV.race} seconds.` : ''}`);
  },
  async bossIsles() { if (await untangle({ big: 1, name: 'The Windy Muddle', hp: 9, x: Z.spots.boss.x, z: Z.spots.boss.z, coins: 28, intro: ['WHOOOO! He only wanted to come to the party! WHOOO! And nobody sent him a card!'] }, foes[0].m)) { await blossom(2, `An orange flower drops into your hands, still warm from the sun.\n\n"Somebody missed a party," says PAL slowly. "Oh dear. Oh, poor thing."`); await advance(16, 'Three wish-blossoms!'); } },
  async moth() {
    const n = 'Grandmother Moth', q = SV.q;
    if (q === 16) { await says(n, `Come in, little light. Sit. You are the first visitor in a hundred moons. Well, the second.`, `The first was Grizzle, a goblin boy from the roots of the Tree. He is hiding here, and he will not come out. He is afraid you will be angry.`, `Before you see him, find my five glow-worms. They hid when they heard him crying. One of them is up high, and one is behind the door you came in by.`); return advance(17); }
    return says(n, q === 17 ? `Look low, in the corners of the garden. And look high, on the toadstools.` : q === 18 ? `Now play the bells for them. Listen first, then copy the tune.` : q === 19 ? `He is at the end of the path. Go gently.` : `The garden is not lonely any more. Thank you, PLAYER.`);
  },
  async bells() { await talk('', 'Four tall bellflowers hang over the path. They ring a little tune, and then they wait.\n\nListen, and play it back.', ['Listen']); if (await singBack(SV.level ? [3, 4, 5] : [2, 3, 4])) { await talk('', 'All the glow-worms light up at once. Down the path, somebody sniffs.', ['Who is there?']); return advance(19); } },
  async grizzle() {
    const n = 'Grizzle the Goblin'; await talk('', 'A goblin boy is sitting on an empty sack, with a wobbly Muddle beside him. He wipes his nose on his sleeve.', ['Say hello']); await says(n, `Go away! They are my blossoms now!`, `Everyone in the Tree has a midsummer party. Every year I hear the music, right through my ceiling. And every year nobody asks me. So I took the lights. No lights, no party. Hah.`, `But then I got so cross that the crossness came out, and it had a FACE, and now it will not go away!`);
    if (!await untangle({ big: 1, name: 'The Great Big Muddle', hp: 11, x: Z.spots.boss.x + 2.5, z: Z.spots.boss.z, coins: 35, intro: ['NOBODY! ASKED! HIM!'] }, foes[0].m)) return;
    await says(n, `It is gone. It feels better without it.`, `I am sorry. I did not mean to make the Tree go to sleep. Here. This is the last one.`); await blossom(3, 'Grizzle holds out a violet flower. His hands are shaking.');
    const i = await talk('', 'What will you say to Grizzle?', ['"Come to the party. I am asking you."', '"Everyone feels left out sometimes. Come home with us."', '"Can you dance? We need someone who can dance."']); await says(n, [`Me? Really? With a proper card and everything?`, `Do they? Even you? ... All right. If you hold my hand on the ladder.`, `I can do one dance. It is mostly stamping.`][i]); return advance(20, 'All four wish-blossoms! Now take them home.');
  },
  async heart() { await talk('', 'Here is the foot of the Tree. Four green stalks are waiting, one for each blossom.', ['Plant the blossoms']); SV.q = 21; save(); await book(STORY.end); if (!SV.own.includes('crown')) { SV.own.push('crown'); SV.look.hat = 'crown'; rebuild(); } coins(50); refresh(); party = 60; await talk('', 'Somebody has made you a crown of small stars. You have 50 petals too.\n\nThe whole Tree is open now. There are golden acorns to find, races to win, and every land to visit again.', ['Join the party']); [392, 494, 587, 494, 659, 587, 494, 392, 523, 659, 784].forEach((f, k) => tone(f, .3, .1, 'triangle', k * .22)); },
  async moth_shop() {
    await shopPage('moth');
  },
  async owl() {
    const n = 'Professor Hoot'; if (await talk(n, `Twit twoo! Welcome to the Owl Library. I ask, you answer, and we stop after three mistakes. Your best score is ${SV.best}.`, ['Start the quiz', 'Not now'])) return; let k = 0, miss = 0; const A = shuffle(['world', 'english', 'maths']);
    await withPanel(async () => { while (miss < 3) { const p = panel(`<div class="top"><h2>Owl quiz</h2><b>Score ${k}. Mistakes ${miss} of 3</b></div><div></div>`, 'wide'), a = A[(k + miss) % 3], r = await ask(p.lastChild, nextQ(a, k > 7 ? 2 : 1)); adapt(a, r.ok && !r.tried); r.ok ? k++ : miss++; } });
    const rec = k > SV.best; SV.best = Math.max(k, SV.best); coins(k * 2); if (rec) sfx.win(); await says(n, `${k} right!${rec ? ' That is a new record. I shall write it in the big book.' : ''} Here are ${k * 2} petals.`);
  },
  async inventors() { const n = 'Bell and Whistle'; if (await talk(n, `"We made a music machine," says Bell.\n"It plays a tune and you copy it," says Whistle.\n"The tune gets longer," they say together. Your best is ${SV.bells} notes.`, ['Have a go', 'Not now'])) return; let k = 2; while (await singBack([k + 1], `Tune of ${k + 1}`, true)) { k++; SV.bells = Math.max(SV.bells, k); save(); } const win = Math.max(0, k - 2) * 4; coins(win); await says(n, k > 2 ? `"You copied ${k} notes!" says Bell. "That is ${win} petals," says Whistle.` : `"Never mind," says Bell. "It muddles us too."`); },
  async basket() { const F = ['The bakery', 'The wing shop', 'The library', 'The workshop', 'The very top'].slice(0, SV.floors); if (!F.length) return says('', 'The basket lift goes up to any door you have already flown to. Climb the tree first, then you can use it.'); const i = await talk('', 'You climb into the basket. Where to?', [...F, 'Stay here']); if (i >= F.length) return; const s = i === 4 ? Z.spots.top : Z.spots[ROOMS[i][0]]; sfx.chime(); await fadeTo(() => place(s.x, s.y + .1, s.z)); },
  async dash() { if (await talk('', `The Tree Dash! Get from here to the very top as fast as you can.${SV.dash ? ` Your best time is ${SV.dash} seconds.` : ''}`, ['Go!', 'Not now'])) return; race = { kind: 'dash', t: 0, n: 0 }; sfx.win(); toast('Up you go!'); },
  async rings() { race = { kind: 'rings', t: 0, n: 0 }; sfx.win(); toast('Fly through the rings!'); hud(); },
};
async function blossom(i, text) { sfx.chime(); burst(me.p.x, me.p.y + 2, me.p.z, FLOWERS[i], 70, 7); await talk('A wish-blossom', text, ['Keep it safe']); }

// ---------- puzzles ----------
async function singBack(lens, title = 'The moon bells', once) {
  const F = [523, 659, 784, 1047]; return withPanel(async () => { for (const len of lens) while (true) {
    const p = panel(`<h2>${title}</h2><p class="dim" aria-live="polite">Listen</p><div class="bells">${FLOWERS.map((c, i) => `<button style="background:${c}" aria-label="Bell ${i + 1}"></button>`).join('')}</div><div class="row"><button class="btn" data-x>Leave it</button></div>`, 'wide'), b = [...p.querySelectorAll('.bells button')], m = p.querySelector('p'), tune = Array.from({ length: len }, () => R(0, 3)); let quit = 0; const ring = async (i, ms = 420) => { tone(F[i], .7, .15, 'sine'); tone(F[i] * 2, .4, .04, 'sine'); b[i].classList.add('lit'); await wait(ms); b[i].classList.remove('lit'); };
    const over = new Promise(r => p.querySelector('[data-x]').onclick = () => { quit = 1; r(-1); }); await wait(650); for (const i of tune) { if (quit) return false; await ring(i); await wait(130); } if (quit) return false; m.textContent = 'Your turn'; let good = true;
    for (const i of tune) { const k = await Promise.race([over, new Promise(r => b.forEach((x, j) => x.onclick = () => r(j)))]); if (k < 0) return false; await ring(k, 170); if (k !== i) { good = false; break; } } if (good) { sfx.yes(); m.textContent = 'Lovely!'; await wait(600); break; } sfx.no(); m.textContent = 'Not quite. Listen again.'; await wait(1000); if (once) return false;
  } return true; });
}
const rule = () => { const k = SV.level === 0 ? 5 : SV.level === 1 ? 4 : 7; return { k, say: `numbers in the ${k} times table` }; };
function setTiles() { const { k } = rule(); let c = R(1, 3); for (let r = 0; r < 7; r++) { c = clamp(c + R(-1, 1), 0, 4); for (const t of Z.tiles.filter(t => t.r === r)) { let n = R(1, 12) * k; if (t.c !== c && Math.random() < .8) do n = R(2, 12 * k); while (n % k === 0); t.n = n; t.lit = 0; t.sunk = 0; while (t.m.children.length) t.m.remove(t.m.children[0]); const d = decal(n, 2.3, '#4a1747'); d.position.y = .03; t.m.add(d); } } }
function stepTile(t) { if (t.sunk) return; const { k } = rule(); if (t.n % k === 0) { if (!t.lit) { t.lit = 1; tone(520 + t.r * 60, .3, .1); burst(t.p.x, .3, t.p.z, '#8ff0c8', 12, 3); } return; } t.sunk = 3; toast(`${t.n} is not in the ${k} times table. Splash!`, 3400); sfx.zap(); }

// ---------- menu ----------
async function journal() {
  if (hs) return hideMenu(); if (seat) seat = null;
  await withPanel(async () => { while (true) {
    const p = panel(`<div class="top"><h2>${esc(SV.name)}'s acorn</h2><button class="btn go" data-v="x">Close</button></div><div class="item"><div><h3>Wish-blossoms</h3><p>${blooms()} of 4 found</p></div><div class="blooms">${FLOWERS.map((c, i) => `<i style="--c:${c}" class="${i < blooms() ? 'on' : ''}"></i>`).join('')}</div></div><div class="item"><div><h3>Golden acorns</h3><p>${SV.acorns.length} of ${ACORNS}. ${LANDS.map(z => `${WIDE[z].short} ${SV.acorns.filter(a => a.startsWith(z)).length}/${(z === 'tree' ? 8 : WIDE[z].fresh ? 0 : 4) + WIDE[z].places.length}`).join(', ')}</p></div><button class="btn go" data-v="clues">Clues</button></div><div class="item"><div><h3>Best scores</h3><p>Owl quiz ${SV.best}. Music machine ${SV.bells}. Tree Dash ${SV.dash ? SV.dash + ' seconds' : 'not run yet'}. Ring race ${SV.race ? SV.race + ' seconds' : 'not run yet'}.</p></div></div><div class="item"><div><h3>Exploring</h3><p>${SV.places.length} of ${PLACES} places found. ${Object.values(SV.fav).filter(f => f.s === 2).length} of ${PLACES} neighbours helped.</p></div></div>${sagaBar()}<div class="opts">${SV.so ? '<button class="btn go" data-v="spy">Secret missions</button>' : ''}<button class="btn go" data-v="garden">My garden${LEARN.wet().size ? ` (${LEARN.wet().size} thirsty)` : ''}</button>${MAGIC.open() ? `<button class="btn go" data-v="magic">Fairy magic</button>` : ''}<button class="btn go" data-v="house">My treehouse</button><button class="btn go" data-v="make">Riddles and treasure</button><button class="btn go" data-v="album">My album</button><button class="btn go" data-v="quests">Quests and pets</button><button class="btn go" data-v="map">Map</button><button class="btn" data-v="dress">Dress up</button><button class="btn" data-v="level">Questions: ${LEVELS[SV.level][0]}</button><button class="btn" data-v="spook">Spooky things</button><button class="btn" data-v="read">Read aloud: ${SV.read ? 'on' : 'off'}</button><button class="btn" data-v="mute">Sound: ${SV.mute ? 'off' : 'on'}</button>${Z.id === 'tree' ? '' : '<button class="btn" data-v="home">Fly home to the Tree</button>'}<button class="btn go" data-v="net">Play together</button><button class="btn" data-v="keep">For grown-ups</button><button class="btn" data-v="how">How to play</button></div>`, 'wide'), v = await click(p, 'button');
    if (v === 'x') return; if (v === 'spy') { setTimeout(socPage); return; } if (v === 'map') { if (await mapPage()) return; continue; } if (v === 'clues') { if (await acornPage()) return; continue; } if (v === 'quests') { await questPage(); continue; } if (v === 'keep') { await KEEP.page(); continue; } if (v === 'spook') { if (await SPK.menu()) return; continue; } if (v === 'magic') { if (await MAGIC.page()) return; continue; } if (v === 'garden') { await LEARN.page(); continue; } if (v === 'tale') { if (await TALE.page()) return; continue; } if (v === 'house') { setTimeout(() => goHouse('')); return; } if (v === 'make') { if (await makeIn()) return; continue; } if (v === 'album') { await albumPage(); continue; } if (v === 'net') { if (await NET.page()) return; continue; } if (v === 'dress') { await wardrobe(); $('hud').hidden = true; } if (v === 'level') { await pickLevel(); $('hud').hidden = true; } if (v === 'read') { SV.read = !SV.read; save(); if (SV.read) speak('I will read to you.'); else hush(); } if (v === 'mute') { SV.mute = !SV.mute; save(); } if (v === 'home') { setTimeout(() => travel('tree', 'top')); return; }
    if (v === 'how') { const q = panel(`<h2>How to play</h2><p>Drag on the left of the screen to move. Drag on the right to look around.</p><p>Tap a person, a door or a treasure on the ground, and you will fly over to it by yourself.</p><p>Hold the wing button to flutter up. When your flutter runs out, keep holding to float gently down. Land to fill it up again.</p><p>The arrow at the top shows you where to go next. The pink button appears when there is something to do.</p><p>On a keyboard, use the arrow keys or WASD to move, space for wings, E for the pink button, Shift to run, N for the map, M for this menu, P for your pet and C for the camera.</p><div class="row"><button class="btn go">Got it</button></div>`, 'wide'); await click(q, 'button'); }
  } });
}

// ---------- places ----------
function person(x, z, o, face = 0, scale = 1, y) { const m = o.model ? makeCritter(o.model) : makeHero({ ...DEFAULT_LOOK, hat: '', ...o.look }, o); m.scale.setScalar(scale); m.position.set(x, y ?? Z.top(x, z), z); m.rotation.y = face; Z.g.add(m); const n = { m, y0: m.position.y, face, dance: o.dance, float: o.float }; npcs.push(n); if (!o.ghost) Z.solids.push({ x, z, r: .5 * scale, bot: m.position.y - 1, top: m.position.y + 2 * scale }); return n; }
const animal = (a, fur, fur2, outfit, more = {}) => ({ animal: a, fur, fur2, outfit, noWings: true, clothes: 0, ...more });
function item(m, x, y, z, get, big = 1.4) { m.position.set(x, y, z); m.userData.y = y; Z.g.add(m); items.push({ m, y, get, big }); }
const beamMat = new T.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: .32, depthWrite: false, fog: false }); // the golden light over an acorn
function refresh() { // rebuild everything that depends on the story so far
  for (const l of [npcs, items, foes]) for (const o of l) bin(o.m); for (const o of homeless) bin(o); homeless = []; npcs = []; items = []; foes = []; Z.solids = Z.solids0.slice(); const S = Z.spots, q = SV.q, id = Z.id;
  if (id === 'tree') {
    if (!SAGA.noBristle()) person(S.bristle.x, S.bristle.z, animal('hedgehog', '#e8c49a', '#fff0dc', '#3f78b0', { hat: '' }), -.5); person(S.oriel.x, S.oriel.z, { look: { hair: 0, hairColour: 10, outfit: 5, hat: 'circlet', wingColour: 6, wings: 1 } }, -.8, 1.05, TOP); person(S.post.x, S.post.z, animal('owl', '#9aa8c0', '#e8eef8', '#3f5fa0', { hat: 'postcap' }), -.3); S.web.m.visible = q <= 3; if (q === 3) { const n = person(S.web.x, S.web.z, { look: { hair: 4, hairColour: 7, outfit: 3 }, ghost: 1 }, STEPS[6].a, .42, S.web.y + 2.2); n.m.rotation.z = PI; n.still = 1; }
    Z.blooms.forEach((b, i) => b.visible = q >= 21); if (q < 21) [[-6, 28, 2], [24, 9, 4], [-19, -3, 6]].forEach(([x, z, h], i) => person(x, z, { look: { hair: h, hairColour: 3 + i * 2, outfit: i + 1, skin: i * 2, wingColour: i + 2, wings: i } }, i * 2, .8));
    else [[-3, 21, 0], [3, 22.5, 1], [0, 26, 2], [-7, 24, 3], [7, 21, 4], [-3.5, 29, 5]].filter(a => a[2] !== 2 || !buddyOut()).forEach(([x, z, k], i) => person(x, z, k === 2 ? { fur: '#8cc070', look: { ears: 1, hair: 6, hairColour: 1, outfit: 8, clothes: 0 }, noWings: 1, dance: 1 } : k === 1 ? animal('rabbit', '#fff', '#ffe9f0', '#e8794a', { dance: 1 }) : k === 4 ? animal('owl', '#a07a54', '#f4e2c6', '#6a4a9a', { dance: 1 }) : { look: { hair: k, hairColour: k + 2, outfit: k, skin: k, wingColour: k % 7 }, dance: 1 }, i, .95));
  }
  if (id === 'bakery') { person(0, -2.6, animal('mouse', '#c8a88a', '#fff0e0', '#fff4f0', { clothes: 1 }), 0, 1, 0); if (q === 4) { npcs[0].m.position.x = -3.4; const m = makeMuddle('sugar'); m.position.set(0, 0, -1.9); Z.g.add(m); foes.push({ m }); } }
  if (id === 'boutique') person(0, -2.6, { look: { hair: 4, hairColour: 8, outfit: 6, hat: 'circlet', clothes: 1, wingColour: 0, extra: 1, skin: 4 } }, 0, 1.12, 0);
  if (id === 'library') person(0, -2.6, animal('owl', '#a07a54', '#f4e2c6', '#3f7a5a', { specs: 1 }), 0, 1.15, 0);
  if (id === 'workshop') { person(-1.1, -2.8, { look: { hair: 5, hairColour: 6, outfit: 1, clothes: 2, skin: 5, extra: 1 } }, .2, .85, 0); person(1.1, -2.8, { look: { hair: 6, hairColour: 6, outfit: 4, clothes: 2, skin: 5 } }, -.2, .85, 0); }
  const N = S.npc, boss = (k, y) => { const m = makeMuddle(k, 1); m.position.set(S.boss.x + (k === 'moon' ? 2.5 : 0), y ?? Z.top(S.boss.x, S.boss.z), S.boss.z); Z.g.add(m); foes.push({ m }); };
  if (id === 'sugar') { person(N.x, N.z, animal('rabbit', '#ffffff', '#ffe9f0', '#ff8fb8', { clothes: 1 }), .8); if (q <= 9) boss('sugar'); }
  if (id === 'snow') { person(N.x, N.z, { look: { hair: 0, hairColour: 10, outfit: 5, skin: 0, wingColour: 1, wings: 1 } }, -.9); if (q <= 12) boss('snow'); Z.tiles.forEach(t => t.m.visible = true); if (q === 11) setTiles(); else Z.tiles.forEach(t => { t.sunk = 0; while (t.m.children.length) t.m.remove(t.m.children[0]); }); }
  if (id === 'isles') { person(N.x, N.z, animal('otter', '#a07050', '#f6e2c8', '#3f6fc0', { hat: 'bow' }), .7); if (q <= 15) boss('isles'); }
  if (id === 'moon') { person(N.x, N.z, { look: { hair: 4, hairColour: 10, outfit: 6, skin: 3, extra: 1, wingColour: 2, wings: 0 } }, -.9, 1.1); if (q <= 19) { if (q >= 16) { const n = person(S.boss.x - 2.2, S.boss.z, { fur: '#8cc070', look: { ears: 1, hair: 6, hairColour: 1, outfit: 8, clothes: 0 }, noWings: 1 }, 0, .95); n.sit = 1; } boss('moon'); } }
  // things to pick up
  const want = { tree: q === 1, sugar: q === 7, moon: q === 17 }[id]; if (want) Z.finds.forEach((f, i) => { const k = id + i; if (SV.finds.includes(k)) return; const m = id === 'tree' ? merge([P('sph', '#6fd8ff', 0, 0, 0, .7, .75, .7), P('cone', '#6fd8ff', 0, .42, 0, .5, .6, .5), P('sph', '#ffffff', -.14, .1, .28, .16)], glowMat, false) : id === 'sugar' ? merge([0, 1, 2, 3, 4].map(i => P('cone', '#ffe066', Math.sin(i * 1.257) * .42, Math.cos(i * 1.257) * .42, 0, .5, .8, .34, 0, 0, -i * 1.257)).concat(P('sph', '#fff2a8', 0, 0, 0, .75, .75, .42)), glowMat, false) : merge([P('cap', '#b8ff9a', 0, 0, 0, .34, .5, .34, PI / 2), P('sph', '#fff', -.09, .12, .4, .12), P('sph', '#fff', .09, .12, .4, .12), P('sph', '#e8ffd0', 0, .02, -.35, .5)], glowMat, false);
    item(m, ...f, () => { SV.finds.push(k); save(); const n = SV.finds.filter(a => a.startsWith(id)).length, all = Z.finds.length; if (n >= all) { if (id === 'tree') advance(2, 'All five! Take them back to Bristle.'); if (id === 'sugar') advance(8, 'Six sugar stars! Back to Truffle.'); if (id === 'moon') advance(18, 'All five glow-worms! Now for the bells.'); } else toast(`${{ tree: 'Dewdrop', sugar: 'Sugar star', moon: 'Glow-worm' }[id]} ${n} of ${all}`); }, 1.9); });
  wideRefresh(); homeRefresh(); eggRefresh(); seasonRefresh(); tale2Refresh(); treasureRefresh(); shopRefresh(); denRefresh(); sagaRefresh();
  Z.acorns.forEach((f, i) => { const k = id + i; if (SV.acorns.includes(k)) return; const ac = merge([P('sph', '#ffc930', 0, -.1, 0, .6, .76, .6), P('half', '#e09a20', 0, .08, 0, .76, .56, .76), P('cyl', '#e09a20', 0, .42, 0, .1, .22, .1), P('sph', '#fff4b8', -.14, 0, .24, .12)], glowMat, false), beam = new T.Mesh(G.cyl, beamMat); beam.scale.set(.7, 9, .7); beam.position.y = 5; ac.add(beam); item(ac, ...f, () => { SV.acorns.push(k); SV.coins += 5; save(); sfx.win(); const n = SV.acorns.length; toast(`Golden acorn! ${n} of ${ACORNS}. ${n === 12 ? 'Halfway! Here are 40 extra petals.' : n === 24 ? 'Rainbow wings are yours!' : n === ACORNS ? "You found them all! The explorer's hat is yours." : '5 petals.'}`, 4200); if (n === 12) coins(40); if (n === ACORNS && !SV.own.includes('explorer')) { SV.own.push('explorer'); SV.look.hat = 'explorer'; rebuild(); save(); } if (n >= 24 && !SV.own.includes('rainbow')) { SV.own.push('rainbow'); SV.look.rainbow = '1'; rebuild(); save(); } }, 1.7); });
  Z.coins.forEach((f, i) => { if (Z.took.has(i)) return; item(merge([0, 1, 2, 3, 4].map(k => P('sph', FLOWERS[i % 4], Math.cos(k * 1.257) * .2, 0, Math.sin(k * 1.257) * .2, .28, .1, .22, 0, -k * 1.257)).concat(P('sph', '#fff6c8', 0, .03, 0, .16)), glowMat, false), ...f, () => { Z.took.add(i); SV.coins++; hud(); }); });
}
function place(x, y, z, yaw) { me.p.set(x, y, z); me.vy = 0; me.air = 0; me.sp = 0; me.safe.copy(me.p); pp3.set(x + 1, y + 2, z); if (yaw !== undefined) { me.yaw = yaw; camYaw = yaw + PI; } else if (Z.trunk && y > 2) { camYaw = Math.atan2(x, z); me.yaw = camYaw + PI; } const cp = Math.cos(camPitch); cam.position.set(x + Math.sin(camYaw) * camDist * cp, y + 4, z + Math.cos(camYaw) * camDist * cp); cat.set(x, y + 1.7, z); wings = wingMax(); }
function enter(id, from) {
  derbyClear(); if (cart) { bin(cart.m); cart = null; NET.moveT = 0; } popBubble(); trick = null; if (Z) bin(Z.g); race = null; npcs = []; items = []; foes = [];
  Z = buildZone(id); Z.took = new Set(); Z.solids0 = Z.solids.slice(); scene.add(Z.g); const I = Z.info; scene.fog = new T.Fog(I.fog[0], I.fog[1], I.fog[2]); sun.color.set(I.sun[0]); sun.intensity = I.sun[1]; hemi.color.set(I.hemi[0]); hemi.groundColor.set(I.hemi[1]); hemi.intensity = I.hemi[2]; refresh();
  const S = Z.spots; if (from === 'top') place(S.top.x, TOP + .05, S.top.z, PI); else if (from && S[from]) place(S[from].x, S[from].y + .05, S[from].z); else place(I.start[0], Z.top(...I.start) + .05, I.start[1], PI);
  if (playing) { SV.zone = Z.room ? 'tree' : id; const b = $('banner'); b.innerHTML = `<b>${esc(I.name)}</b>`; b.hidden = false; setTimeout(() => b.hidden = true, 2600); } hud();
}
async function travel(id, from) { busy++; release(); $('fade').textContent = `Off to ${ZI[id].name.replace(/^The /, 'the ')}…`; await fadeTo(() => { enter(id, from); frames = 0; }); busy--; save(); setTimeout(() => $('fade').textContent = '', 400); }

// ---------- what the pink button does ----------
function actions() {
  actions.all = [];
  if (hs) return hideAct(); if (seat) return null; const ra = rideAct(); if (ra) return ra; const L = [], S = Z.spots, q = SV.q, add = (k, label, run, r = 3) => S[k] && L.push({ ...S[k], r, label, run });
  if (Z.id === 'house') { add('exit', 'Go outside', () => travel('tree', 'house'), 1.7); homeActions(L); }
  else if (Z.room) { add('exit', 'Go outside', () => travel('tree', Z.id), 2.2); add('keeper', Z.id === 'boutique' ? 'Go shopping' : 'Talk', { bakery: RUN.bakery, boutique: RUN.moth_shop, library: RUN.owl, workshop: RUN.inventors, den: denTalk }[Z.id], 3.4); }
  else if (Z.id === 'tree') {
    if (!SAGA.noBristle()) add('bristle', 'Talk', RUN.bristle); add('oriel', 'Talk', RUN.oriel); add('ladder', 'Climb the ladder', RUN.ladder, 2.4); add('slide', 'Ride the Whizzer', whizz, 2.4); add('basket', 'Basket lift', RUN.basket, 2.8); if (!race) add('dash', 'Tree Dash', RUN.dash, 2.6); add('house', 'Open the little door', houseDoor, 2.2); if (!race) add('hide', 'Hide and seek', hideSign, 2.4); if (!race) add('garden', 'Look at your garden', () => withPanel(LEARN.page), 3.6); if (q === 3) add('web', 'Help', RUN.web, 2.4); if (q === 20) add('heart', 'Plant the blossoms', RUN.heart, 4);
    ROOMS.forEach(([id], i) => add(id, 'Knock on the door', async () => { sfx.knock(); busy++; await wait(520); busy--; if (q < 4) return says('', '"Not today, thank you!" calls a voice. Perhaps they are busy.'); return travel(id); }, 2));
  } else { add('exit', 'Back to the Tree', () => travel('tree', 'top'), 2.6); }
  if (Z.id === 'sugar') { add('npc', 'Talk', RUN.truffle); if (q === 9) add('boss', 'Untangle it', RUN.bossSugar, 6.5); } if (Z.id === 'snow') { add('npc', 'Talk', RUN.lumi); if (q === 12) add('boss', 'Untangle it', RUN.bossSnow, 6.5); }
  if (Z.id === 'isles') { add('npc', 'Talk', RUN.captain); if (!race && q >= 14) add('start', 'Start the ring race', RUN.rings, 2.2); if (q === 15) add('boss', 'Untangle it', RUN.bossIsles, 6.5); } if (Z.id === 'moon') { add('npc', 'Talk', RUN.moth); if (q === 18) add('bells', 'Listen', RUN.bells, 4); if (q === 19) add('boss', 'Say hello', RUN.grizzle, 6); }
  if (!Z.room) { rideActions(add); tale2Actions(L); add('board', 'Riddles and treasure', makePage, 2.4); add('stall', 'Look in the stall', () => shopPage('stall'), 3.4); add('host', 'Talk', seasonTalk, 2.8); if (eggM) L.push({ x: NEST[0], z: NEST[1], y: Z.h(...NEST), r: 2.4, label: 'Cuddle the egg', run: warmEgg }); }
  const n0 = L.length; actions.all = L; spyActions(L); sagaActions(L); const n1 = L.length; wideActions(L); MAGIC.acts(L); let best = null, bd = 1; L.forEach((a, i) => { const d = Math.hypot(a.x - me.p.x, a.z - me.p.z) / a.r, k = i >= n0 && i < n1 ? d * .35 : d; if (d < 1 && k < bd && Math.abs(a.y - me.p.y) < 2.6) { bd = k; best = a; } }); return best || rescue() || (Z.id === 'house' ? homeAct() : hideBack() || NET.helpAct());
}
let nowAct = null; async function act() { if (busy || !nowAct || slide) return; const a = nowAct; nowAct = null; $('act').hidden = true; me.yaw = Math.atan2(a.x - me.p.x, a.z - me.p.z); await a.run(); }

// ---------- controls ----------
const keys = {}, joy = { x: 0, y: 0, id: null }; let look = null, wantJump = 0, holdJump = false; const touches = new Map(); let pinch = 0;
function release() { joy.x = joy.y = 0; joy.id = null; holdJump = false; for (const k in keys) keys[k] = false; const s = $('stick'); s.style.cssText = ''; s.firstElementChild.style.transform = ''; look = null; touches.clear(); }
const zone = $('stickZone'), stick = $('stick'); let base = [0, 0];
zone.addEventListener('pointerdown', e => { if (joy.id !== null || busy) return; joy.id = e.pointerId; try { zone.setPointerCapture(e.pointerId); } catch { } const r = zone.getBoundingClientRect(), x = clamp(e.clientX, 64, r.right), y = clamp(e.clientY, r.top + 60, r.bottom - 64); base = [x, y]; stick.style.left = x - 60 + 'px'; stick.style.bottom = r.bottom - y - 60 + 'px'; moveJoy(e); });
function moveJoy(e) { let x = (e.clientX - base[0]) / 52, y = (e.clientY - base[1]) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = -y; stick.firstElementChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; }
zone.addEventListener('pointermove', e => { if (e.pointerId === joy.id) moveJoy(e); });
for (const n of ['pointerup', 'pointercancel']) zone.addEventListener(n, e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; stick.style.cssText = ''; stick.firstElementChild.style.transform = ''; } });
canvas.addEventListener('pointerdown', e => { if (busy) return; touches.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch { } look = [e.clientX, e.clientY]; pinch = 0; });
canvas.addEventListener('pointermove', e => { if (!touches.has(e.pointerId)) return; const o = touches.get(e.pointerId); touches.set(e.pointerId, [e.clientX, e.clientY]); if (touches.size === 1) { camYaw -= (e.clientX - o[0]) * .0065; camPitch = clamp(camPitch + (e.clientY - o[1]) * .0045, -.05, 1.15); camHold = 2; } else { const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) camDist = clamp(camDist * pinch / d, 4.5, 15); pinch = d; } });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { touches.delete(e.pointerId); pinch = 0; });
canvas.addEventListener('wheel', e => { e.preventDefault(); camDist = clamp(camDist * (1 + e.deltaY * .001), 4.5, 15); }, { passive: false }); addEventListener('contextmenu', e => { if (!/TEXTAREA|INPUT/.test(e.target.tagName)) e.preventDefault(); });
$('jump').addEventListener('pointerdown', e => { e.preventDefault(); wantJump = .14; holdJump = true; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('jump').addEventListener(n, () => holdJump = false);
$('act').addEventListener('click', act); $('menuBtn').addEventListener('click', () => { if (!busy) journal(); });
addEventListener('keydown', e => { if (busy || !playing || /TEXTAREA|INPUT/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (k === ' ' || k.startsWith('arrow')) e.preventDefault(); keys[k] = true; if (k === ' ' && !e.repeat) { wantJump = .14; holdJump = true; } if (e.repeat) return; if (k === 'e' || k === 'enter') { e.preventDefault(); act(); } if (k === 'j' || k === 'm') journal(); if (k === 'n') openMap(); if (k === 'p') petMenu(); if (k === 'c') camera(); if (k === 'b') openBag(); });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; if (e.key === ' ') holdJump = false; }); addEventListener('blur', release);

// ---------- walking and flying ----------
function floorAt(x, z, y) { let f = Z.h(x, z), pl = null; for (const p of Z.plats) if (p.top <= y + .55 && p.top > f && (!p.on || p.on()) && Math.hypot(x - p.x, z - p.z) < reachOf(p)) { f = p.top; pl = p; } return [f, pl]; }
const turn = (a, b, k) => { let d = (b - a) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return a + d * k; };
let flapT = 0;
function steer() { let ix = joy.x + ((keys.d || keys.arrowright) ? 1 : 0) - ((keys.a || keys.arrowleft) ? 1 : 0), iy = joy.y + ((keys.w || keys.arrowup) ? 1 : 0) - ((keys.s || keys.arrowdown) ? 1 : 0), l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; l = 1; } return l < .12 ? [0, 0, 0] : [ix, iy, l]; }
function walk(dt) {
  if (cart) return cartStep(dt); if (seatTick(dt)) return;
  const [ix, iy, l] = busy ? [0, 0, 0] : steer(), fast = (SV.run !== !!keys.shift) && l > .6, S = 6.4 * SPK.slow * (fast ? 1.5 : 1) * (bubble ? .9 : sprint(l, dt) * (mounted() ? 1.3 : 1)), ox = me.p.x, oz = me.p.z, sy = Math.sin(camYaw), cy = Math.cos(camYaw), vx = (cy * ix - sy * iy) * S, vz = (-sy * ix - cy * iy) * S; me.sp += (l * S - me.sp) * Math.min(1, dt * 12); me.fast = fast;
  if (l) { me.yaw = turn(me.yaw, Math.atan2(vx, vz), Math.min(1, dt * 13)); me.p.x += vx * dt; me.p.z += vz * dt; }
  for (const s of Z.solids) { const dx = me.p.x - s.x, dz = me.p.z - s.z, d = Math.hypot(dx, dz), m = s.r + .38; if (d < m && me.p.y < s.top && me.p.y > (s.bot ?? -99)) { const k = d < .01 ? 1 : m / d; me.p.x = s.x + dx * k; me.p.z = s.z + dz * k; } }
  let rr = Math.hypot(me.p.x, me.p.z); if (Z.trunk && me.p.y < TOP - .3) { const m = TR(me.p.y) + .55; if (rr < m) { const k = m / Math.max(rr, .01); me.p.x *= k; me.p.z *= k; rr = m; } } if (rr > Z.R) { me.p.x *= Z.R / rr; me.p.z *= Z.R / rr; }
  edge(ox, oz, l, dt); let [f, pl] = floorAt(me.p.x, me.p.z, me.p.y); const on = me.p.y <= f + .05 || (me.vy <= 0 && me.air < .02 && me.p.y - f < .45);
  wantJump -= dt; if (on) { me.p.y = f; me.vy = 0; me.air = 0; wings = Math.min(wingMax(), wings + dt * 4); } else me.air += dt;
  if (wantJump > 0 && me.air < .13 && !busy) { me.vy = 9.6; me.air = .2; wantJump = 0; me.p.y += .06; sfx.jump(); }
  const frozen = Z.id === 'snow' && SV.q === 11 && Math.abs(me.p.z) < 13.5; flying = false;
  if (me.air > 0) {
    if (holdJump && !busy && me.vy < 5.8 && wings > 0 && !frozen) { flying = true; wings -= dt; me.vy = Math.min(5.8, me.vy + 62 * dt); flapT -= dt; if (flapT < 0) { flapT = .13; sfx.flap(); burst(me.p.x, me.p.y + .8, me.p.z, pick(['#ffffff', '#ffe066', LOOK.wingColour[SV.look.wingColour] || '#fff']), 2, 1.2); } }
    else me.vy = Math.max(holdJump && !frozen ? -2.4 : -17, me.vy - 24 * dt); if (bubble) me.vy = clamp(me.vy, -1.3, 6.5);
    const y0 = me.p.y; me.p.y += me.vy * dt; [f, pl] = floorAt(me.p.x, me.p.z, Math.max(y0, me.p.y) - .45); if (me.vy <= 0 && me.p.y <= f) { me.p.y = f; if (pl && pl.bounce && !busy) { me.vy = pl.bounce; me.p.y += .08; me.air = .2; pl.hit = clock; wings = wingMax(); sfx.boing(); burst(me.p.x, f + .3, me.p.z, '#ff9ccb', 16, 4); } else { me.vy = 0; me.air = 0; } }
  }
  if (Z.room && me.p.y > 4.2) { me.p.y = 4.2; me.vy = Math.min(0, me.vy); } if (hs) hideWalk();
  if (Z.info.swim && me.p.y > 30) { me.p.y = 30; me.vy = Math.min(0, me.vy); }
  if (Z.trunk && me.p.y > 71) { me.p.y = 71; me.vy = Math.min(0, me.vy); }
  if (me.air === 0) { me.pl = pl; me.gy = me.p.y; perchTick(f, pl); if (pl ? pl.safe : Z.id === 'snow' ? Math.abs(me.p.z) > 13.6 : !Z.hh) me.safe.copy(me.p); if (pl?.tile && SV.q === 11) stepTile(pl.tile); if (pl?.step !== undefined || pl?.top === TOP) reach(pl); }
  if (Z.kill !== undefined && me.p.y < Z.kill) { burst(me.p.x, me.p.y + 1.2, me.p.z, '#cfeaff', 40, 6); sfx.no(); const o = me.p.clone(); me.p.copy(me.safe); me.p.y += .1; o.subVectors(me.p, o); cam.position.add(o); cat.add(o); pp3.add(o); me.vy = 0; toast(Z.hh ? 'The wind puts you back.' : 'Brrr! Back to the edge.'); }
  if (Z.id === 'snow' && SV.q === 11 && me.p.z < -12.4 && me.air === 0 && !busy) advance(12, 'You did it! The pond freezes solid behind you.');
  if (race) runRace(dt);
}
function reach(p) { const n = p.top === TOP ? 5 : [9, 18, 27, 36].filter(i => p.step >= i).length; if (n > SV.floors) { SV.floors = n; save(); if (n < 5) toast(`You reached ${ZI[ROOMS[n - 1][0]].name}. The basket lift can bring you back here.`, 4200); else toast('The very top! The basket lift can bring you back here.', 4200); } }
function runRace(dt) {
  if (!busy) race.t += dt; const b = $('banner'); b.hidden = !!busy; const t = race.t.toFixed(1); b.innerHTML = `<b>${t}</b>${race.kind === 'dash' ? 'To the very top!' : race.kind === 'derby' ? `Ring ${Math.min(12, race.n + 1)} of 12` : `Ring ${Math.min(8, race.n + 1)} of 8`}`; const finish = (k, prize) => { const s = +race.t.toFixed(1), rec = !SV[k] || s < SV[k]; if (rec) SV[k] = s; race = null; b.hidden = true; coins(prize); sfx.win(); return `${s} seconds!${rec ? ' A new best time!' : ''} You win ${prize} petals.`; };
  if (race.kind === 'dash' && me.p.y >= TOP - .1 && me.air === 0) { const tog = race.id, s = +race.t.toFixed(1), msg = finish('dash', 15); toast(tog ? NET.dashed(tog, s) + msg : msg, 5000); }
  else if (race.kind === 'dash' && race.t > 240) { race = null; b.hidden = true; toast('The Tree Dash is over. Try again whenever you like.'); }
  else if (race.kind === 'derby') derbyStep(finish);
  else if (race.kind === 'rings') { const r = Z.rings[race.n]; if (Math.hypot(r[0] - me.p.x, r[1] - me.p.y - 1.1, r[2] - me.p.z) < 2.5) { burst(...r, '#ffe066', 30, 6); tone(520 + race.n * 70, .4, .12); race.n++; wings = wingMax(); if (race.n >= 8) { const m = finish('race', 15); if (SV.q === 14) advance(15, m + ' The way to the far island is open.'); else toast(m, 5000); } else hud(); } }
}

// ---------- the Whizzer ----------
async function whizz() {
  busy++; release(); await fadeTo(() => { slide = buildSlide(); slide.t = .01; slide.th = 0; slide.v = 0; slide.got = 0; scene.add(slide.root); Z.g.visible = false; scene.fog = new T.Fog('#ffd6ea', 20, 95); for (let i = 0; i < 46; i++) { const t = .06 + i * .0198, th = Math.sin(i * .55) * 1.25, s = slide.spot(t, th, 1.75), m = merge([0, 1, 2, 3, 4].map(k => P('sph', '#ffffff', Math.cos(k * 1.257) * .22, 0, Math.sin(k * 1.257) * .22, .3, .14, .24, 0, -k * 1.257)).concat(P('sph', '#ff4f9a', 0, .05, 0, .22)), glowMat, false); m.position.copy(s.p).addScaledVector(s.up, .45); m.quaternion.setFromUnitVectors(V(0, 1, 0), s.up); slide.root.add(m); slide.items.push({ t, th, m }); } });
  busy--; toast('Wheee! Steer left and right to catch the petals.', 3600); $('jump').hidden = $('run').hidden = $('wingbar').hidden = true;
}
function slideStep(dt) {
  const s = slide, [ix] = steer(); s.v = Math.min(25, s.v + dt * 9); s.t += s.v * dt / s.len; s.w = (s.w || 0) + ((ix * 3.4 - Math.sin(s.th) * 1.6) - (s.w || 0)) * Math.min(1, dt * 7); s.th = clamp(s.th + s.w * dt, -1.9, 1.9);
  for (const i of s.items) if (!i.hit && Math.abs(i.t - s.t) < .006 && Math.abs(i.th - s.th) < .42) { i.hit = 1; i.m.visible = false; s.got++; SV.coins++; tone(700 + s.got % 12 * 60, .16, .09); burst(i.m.position.x, i.m.position.y, i.m.position.z, '#ffffff', 8, 3); }
  if (s.t >= .985 && !s.out) { s.out = 1; endSlide(); } const h = s.spot(s.t, s.th, 2.45), m = new T.Matrix4(), b = s.spot(Math.max(0, s.t - 6.2 / s.len), s.th * .5, .1), z = h.f, x = V(0, 0, 0).crossVectors(h.up, z).normalize(); m.makeBasis(x, h.up, z); hero.visible = true; hero.position.copy(h.p); hero.quaternion.setFromRotationMatrix(m); animHero(hero, dt, 0, true, false); const u = hero.userData; u.legs[0].rotation.x = u.legs[1].rotation.x = -1.45; hero.position.addScaledVector(h.up, -.38); u.arms[0].rotation.x = u.arms[1].rotation.x = -2.6 + Math.sin(clock * 14) * .15;
  cam.position.lerp(b.p, s.v < 1 ? 1 : Math.min(1, dt * 14)); cam.up.lerp(V(0, 1, 0).addScaledVector(h.up, .4).normalize(), .15); cat.lerp(h.p.clone().addScaledVector(h.f, 4).addScaledVector(h.up, 1), Math.min(1, dt * 16)); cam.lookAt(cat); if (pal) { pal.visible = true; pal.position.copy(h.p).addScaledVector(h.up, 1.5).addScaledVector(x, .9); pal.quaternion.copy(hero.quaternion); animHero(pal, dt, 0, true, false, { flap: 1 }); } if (Math.random() < .5) burst(h.p.x, h.p.y, h.p.z, pick(FLOWERS), 1, 2); sun.position.set(0, 160, 0);
}
async function endSlide() { const n = slide.got; busy++; await fadeTo(() => { scene.remove(slide.root); slide.root.traverse(o => o.geometry?.dispose()); slide = null; cam.up.set(0, 1, 0); Z.g.visible = true; const f = Z.info.fog; scene.fog = new T.Fog(f[0], f[1], f[2]); hero.rotation.set(0, 0, 0); if (pal) pal.rotation.set(0, 0, 0); place(0, Z.top(0, 13.5) + 1.5, 13.5, 0); me.vy = 11; me.air = .3; }); busy--; $('jump').hidden = $('run').hidden = $('wingbar').hidden = false; sfx.boing(); burst(me.p.x, me.p.y, me.p.z, '#ffe066', 50, 7); save(); toast(`Out of the trapdoor you pop! You caught ${n} petals.`, 3600); }

// ---------- the world ticking over ----------
let windN = null, chirp = 3, stepN = 0;
function ambience(dt) {
  if (!AC || AC.state !== 'running') return; if (!windN) { const b = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .97 + (Math.random() * 2 - 1) * .03; d[i] = l * 3; } const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; s.connect(f).connect(g).connect(AC.destination); s.start(); windN = { g, f }; }
  const v = SV.mute ? 0 : slide ? .22 : Z.room ? .012 : .04 + (Z.trunk ? Math.min(.05, me.p.y * .001) : 0) + (Z.id === 'snow' ? .04 : 0); windN.g.gain.setTargetAtTime(v, AC.currentTime, .4); windN.f.frequency.value = 380 + Math.sin(clock * .3) * 160 + (slide ? 700 : 0);
  if (playing && me.sp > 1.5 && me.air === 0 && !slide) { stepN += dt * me.sp; if (stepN > 2.5) { stepN = 0; tone(Z.info.snow ? 420 : 130, .07, .03, Z.info.snow ? 'sawtooth' : 'sine', 0, 80); } }
  chirp -= dt; if (chirp < 0) { chirp = 2 + Math.random() * 5; if (Z.id === 'moon') [0, .09, .18].forEach(t => tone(2600, .05, .012, 'sine', t)); else if (!Z.room && !slide) { const f = 1800 + Math.random() * 900; [0, .13, .26].forEach((t, i) => tone(f + i * 160, .1, .02, 'sine', t, f + 500)); } }
}
function setRun() { SV.run = !SV.run; $('run').setAttribute('aria-pressed', SV.run); save(); } $('run').addEventListener('click', setRun);
const cat = V(0, 26, 0); let last = 0, slow = 0, frames = 0, noteT = 0, camNow = 8.5;
marker = grp(0, 0, 0, merge([P('rock', '#ff5f9a', 0, 0, 0, .6, .95, .6)], glowMat, false), new T.Mesh(new T.CylinderGeometry(.5, .5, 40, 14, 1, true), new T.MeshBasicMaterial({ color: '#ffc4dc', transparent: true, opacity: .17, depthWrite: false, side: T.DoubleSide, fog: false }))); marker.children[1].position.y = 19; scene.add(marker); marker.visible = false;
function camClear(cp) { // bring the camera closer when a tree or toadstool is in the way
  const full = (Z.room ? 7.4 : camDist) * (.45 + .55 * bodyK), y0 = me.p.y + 1.7 * bodyK, sx = Math.sin(camYaw) * cp, sy = Math.sin(camPitch), sz = Math.cos(camYaw) * cp; let d = full, NS = Z.solids.filter(s => s.r > .6 && Math.abs(s.x - me.p.x) < 21 && Math.abs(s.z - me.p.z) < 21), NO = Z.occ.filter(o => Math.abs(o[0] - me.p.x) < 21 && Math.abs(o[2] - me.p.z) < 21);
  if (!Z.room) for (let k = 1.6; k < full + .5; k += .4) { const x = me.p.x + sx * k, y = y0 + sy * k, z = me.p.z + sz * k; if (y < Z.h(x, z) + .35 || Z.trunk && y < TOP - 1 && Math.hypot(x, z) < TR(y) + .7 || NS.some(s => y < s.top && y > (s.bot ?? -99) && Math.hypot(s.x - x, s.z - z) < s.r + .45) || NO.some(o => Math.abs(o[0] - x) < 3 && Math.hypot(o[0] - x, o[1] - y, o[2] - z) < o[3] + .35)) { d = Math.max(2.2, k - .5); break; } }
  camNow += (d - camNow) * (d < camNow ? .3 : .06); return camNow;
}
function frame(ms) {
  requestAnimationFrame(frame); const raw = (ms - last) / 1000, dt = Math.max(.001, Math.min(.045, raw)); last = ms; clock += dt; if (!Z || !hero) return;
  pictureTick(raw);
  for (const f of Z.tick) f(clock); casting -= dt;
  if (slide) slideStep(dt); else {
    if (playing) walk(dt); hero.visible = playing; hero.position.copy(me.p); hero.rotation.set(0, me.yaw, 0); animHero(hero, dt, me.sp, me.air > .06, casting > 0, { flap: flying }); const u = hero.userData; u.legs.forEach(l => l.rotation.z = 0); if (party > 0 && me.sp < .5 && me.air === 0 && !photo && !cart) dance(u, 1); if (mounted()) { mountHero(); NET.pose(hero, 'sit'); }
    const [ff] = floorAt(me.p.x, me.p.z, me.p.y); blob.visible = playing && ff > -50 && (me.air > .05 || !sun.castShadow); blob.position.set(me.p.x, ff + .05, me.p.z); const k = 1 - Math.min(.6, (me.p.y - ff) * .06); blob.scale.setScalar(k * 1.3);
    if (pal) { pal.visible = playing; const a = view ? me.yaw + PI / 2 : camYaw + PI / 2, tx = me.p.x + Math.sin(a) * 1.25, ty = me.p.y + 1.75 + Math.sin(clock * 2.4) * .16, tz = me.p.z + Math.cos(a) * 1.25; const t = Math.min(1, dt * 5); pp3.x += (tx - pp3.x) * t; pp3.y += (ty - pp3.y) * t; pp3.z += (tz - pp3.z) * t; pal.position.copy(pp3); pal.rotation.set(0, turn(pal.rotation.y, me.yaw, Math.min(1, dt * 6)), 0); animHero(pal, dt, 0, true, false, { flap: 1 }); if (Math.random() < .1) burst(pp3.x, pp3.y, pp3.z, SV.pal.col, 1, .7); }
    if (SV.trail && me.sp > 3 && playing && Math.random() < .5) burst(me.p.x, me.p.y + .5, me.p.z, pick(TRAILS[SV.trail] || TRAILS.trailstar), 1, .8);
  }
  wideTick(dt); petFx(dt); bubbleTick(dt); shopTick(dt); tale2Tick(dt); spyTick(dt); sagaTick(dt); socTick(dt); seasonTick(dt); photoTick(); homeTick(dt); hideTick(dt); if (playing && !slide) { coachTick(dt); farTick(dt); hereTick(dt); }
  for (const n of npcs) { const d = Math.hypot(n.m.position.x - me.p.x, n.m.position.z - me.p.z); if (!view) n.m.visible = d < 100; if (d > 100) continue; if (!n.still) n.m.rotation.y = turn(n.m.rotation.y, d < 9 && playing ? Math.atan2(me.p.x - n.m.position.x, me.p.z - n.m.position.z) : n.face, Math.min(1, dt * 4)); animHero(n.m, dt, 0, false, false); if (n.dance) dance(n.m.userData, n.face); if (n.sit) { n.m.position.y = n.y0 - .4; n.m.userData.legs.forEach(l => l.rotation.x = -1.5); } }
  for (const f of foes) if (f.m.visible = !f.m.userData.gone && Math.hypot(f.m.position.x - me.p.x, f.m.position.z - me.p.z) < 100) animMuddle(f.m, dt);
  for (let i = items.length - 1; i >= 0; i--) { const t = items[i]; if (!(t.m.visible = Math.abs(t.m.position.x - cam.position.x) < 75 && Math.abs(t.m.position.z - cam.position.z) < 75)) continue; t.m.rotation.y += dt * 1.6; if (t.m.children[0]) t.m.children[0].visible = Math.hypot(t.m.position.x - me.p.x, t.m.position.z - me.p.z) < 32; t.m.position.y = t.y + Math.sin(clock * 2 + i) * .13; if (playing && !busy && !slide && Math.hypot(t.m.position.x - me.p.x, t.m.position.z - me.p.z) < t.big && Math.abs(t.y - .9 - me.p.y) < 1.9) { items.splice(i, 1); bin(t.m); burst(t.m.position.x, t.y, t.m.position.z, '#fff0b0', 14); sfx.get(); t.get(); } }
  if (Z.tiles) for (const t of Z.tiles) { if (t.sunk) t.sunk = Math.max(0, t.sunk - dt); t.m.position.y += ((t.sunk ? -1.9 : 0) - t.m.position.y) * Math.min(1, dt * 7); }
  if (Z.ringM) Z.ringM.forEach((r, i) => { const on = race && race.n === i; r.visible = !race || i >= race.n; r.scale.setScalar(on ? 1.15 + Math.sin(clock * 6) * .08 : 1); r.children[0].material.opacity = on ? 1 : .5; });
  if (party > 0 && (Z.id === 'tree' || Z.id === 'lost')) { party -= dt; if (Math.random() < dt * 2.2) { const a = Math.random() * 6.28, r = 12 + Math.random() * 10; burst(Math.sin(a) * r, 9 + Math.random() * 14, 18 + Math.cos(a) * r * .5, pick(FLOWERS), 34, 9); tone(300 + Math.random() * 500, .3, .05, 'triangle', 0, 120); } }
  for (let i = 0; i < PN; i++) if (pv[i].t > 0) { const p = pv[i]; p.t -= dt; p.v.y -= 5 * dt; pp[i * 3] += p.v.x * dt; pp[i * 3 + 1] = p.t <= 0 ? -999 : pp[i * 3 + 1] + p.v.y * dt; pp[i * 3 + 2] += p.v.z * dt; } pg.attributes.position.needsUpdate = true;
  // camera. On the tree it swings round to the outside, so you always see the trunk, the doors and the next step.
  if (slide) { } else if (!playing && !view) { const a = Math.sin(clock * .06) * .5 + .15, tall = innerWidth < innerHeight, w = tall ? 84 : 78, o = tall ? 0 : 19; cam.position.set(Math.sin(a) * w, 17, Math.cos(a) * w); cat.set(-Math.cos(a) * o, tall ? 26 : 37, Math.sin(a) * o); cam.lookAt(cat); }
  else if (view) { const k = Math.min(1, dt * (view.fast ? 7 : 4)); cam.position.lerp(view.pos, k); cat.lerp(view.at, k); cam.lookAt(cat); }
  else {
    camHold -= dt; const onTree = Z.trunk && me.p.y > 1.2 && me.p.y < TOP - 1 && Math.hypot(me.p.x, me.p.z) < 15; if (onTree && camHold < 0) camYaw = turn(camYaw, Math.atan2(me.p.x, me.p.z) + clamp(-Math.sin(me.yaw - Math.atan2(me.p.x, me.p.z)), -1, 1) * .38 * Math.min(1, me.sp / 4), Math.min(1, dt * 3)); else if (me.sp > 2 && camHold < 0 && !Z.room) { const t = me.yaw + PI, d = Math.abs(((t - camYaw) % (PI * 2) + PI * 3) % (PI * 2) - PI); if (d < 2.3) camYaw = turn(camYaw, t, Math.min(1, dt * 1.1)); }
    const cp = Math.cos(camPitch), cd = camClear(cp), to = V(me.p.x, me.p.y + 1.7 * bodyK, me.p.z), want = V(to.x + Math.sin(camYaw) * cp * cd, to.y + Math.sin(camPitch) * cd, to.z + Math.cos(camYaw) * cp * cd); want.y = Math.max(want.y, Z.h(want.x, want.z) + .7); if (Z.trunk && want.y < TOP - 1) { const r = Math.hypot(want.x, want.z), m = TR(want.y) + 1.4; if (r < m) { want.x *= m / r; want.z *= m / r; } } cam.position.lerp(want, Math.min(1, dt * 11)); cat.lerp(to, Math.min(1, dt * 15)); cam.lookAt(cat);
  }
  const mc = playing ? me.p : V(0, 14, 26); if (!slide) { sun.position.set(mc.x + 16, mc.y + 38, mc.z + 20); sun.target.position.copy(mc); } Z.sky.position.copy(cam.position); Z.motes.position.set(cam.position.x, playing ? me.p.y - 5 : 4, cam.position.z);
  const mp = Z.motes.geometry.attributes.position; for (let i = 0; i < mp.count; i++) { let y = mp.getY(i) + (Z.info.snow ? -1.7 : .25) * dt; if (y < 0) y = 16; if (y > 16) y = 0; mp.setXYZ(i, mp.getX(i) + Math.sin(clock + i) * dt * .4, y, mp.getZ(i)); } mp.needsUpdate = true; ambience(dt);
  if (playing && !slide) {
    const g = goal(), at = g && g.at; marker.visible = !!at && !view && !busy && !Z.room; if (at) { const d = Math.hypot(at.x - me.p.x, at.z - me.p.z); marker.position.set(at.x, at.y + (d < 5 ? 3.9 : 3.5) + Math.sin(clock * 3) * .15, at.z); marker.children[1].visible = d > 9 && at.y < 3; const a = Math.atan2(at.x - me.p.x, at.z - me.p.z); $('arrow').style.transform = `rotate(${(camYaw + PI - a) * 180 / PI}deg)`; }
    nowAct = busy ? null : actions(); const b = $('act'); b.hidden = !nowAct; if (nowAct && b.textContent !== nowAct.label) b.textContent = nowAct.label; const w = $('wingbar'); w.firstElementChild.style.width = clamp(wings / wingMax(), 0, 1) * 100 + '%'; w.style.opacity = wings < wingMax() ? 1 : .35;
  } else marker.visible = false;
  if (AC && !SV.mute && clock > noteT && !(SPK.dark() && SPK.lv()) && AC.state === 'running') { noteT = clock + pick([.42, .42, .84, 1.26]); const s = Z.info.scale, f = 262 * 2 ** ((pick(s) + 12 * R(0, 1)) / 12); tone(f, 1.8, .022, 'sine'); if (Math.random() < .25) tone(f / 2, 2.8, .025, 'triangle'); }
  NET.tick(dt); gfxTick(dt); paint();
}
function dance(u, o) { const k = clock * 8 + o; u.b.rotation.z = Math.sin(k) * .14; u.arms[0].rotation.x = -1.5 + Math.sin(k) * 1.2; u.arms[1].rotation.x = -1.5 - Math.sin(k) * 1.2; u.b.position.y = Math.abs(Math.sin(k)) * .18; }

// ---------- start ----------
async function begin(isNew) {
  $('title').hidden = true; if (isNew) { SV = fresh(); SV.look = { ...DEFAULT_LOOK }; await book(STORY.open); } playing = true; enter(ZI[SV.zone] ? SV.zone : 'tree'); rebuild(); if (!isNew) { comeBack(); if (SAGA.mid()) prefer = 'story'; } $('hud').hidden = false; $('run').setAttribute('aria-pressed', SV.run); hud();
  if (isNew) { me.yaw = 0; await wardrobe(true); me.yaw = PI; camYaw = 0; await pickLevel(true); if (NET.code) toast('Tap a name on the left to fly to them.', 5500); else coach = 1; } save();
}
function titleScreen() { $('load').textContent = 'A magic tree, a pair of brand new wings, and four stolen wishes.'; const b = $('titleBtns'); b.innerHTML = hasSave ? '<button class="btn go" data-c>Carry on</button><button class="btn" data-n>New story</button>' : '<button class="btn go" data-n>Through the hedge</button>'; const c = b.querySelector('[data-c]'), n = b.querySelector('[data-n]'); if (c) c.onclick = () => begin(false); n.onclick = () => { if (hasSave && !n.dataset.sure) { n.dataset.sure = 1; n.textContent = 'Start a new one? This story will be kept.'; return; } if (hasSave && !KEEP.shelve()) { $('load').textContent = 'There is no room on this device to keep another story. Ask a grown-up to help.'; return; } begin(true); }; }
function start() { picture(startPic); resize(); const z = SV.zone; enter('tree'); SV.zone = z; rebuild(); titleScreen(); requestAnimationFrame(frame); document.fonts?.ready.then(() => { if (Z && !playing) enter('tree'); SV.zone = z; }); }
