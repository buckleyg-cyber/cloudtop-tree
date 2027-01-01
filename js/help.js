// Things that make the game easier to play: getting back after a fall, arrows that know the way, coaching, speed and picture quality.

// ---------- falling ----------
// The last ledge you stood on. If you tumble a long way below it, the pink button offers to take you back.
const perch = { x: 0, y: 0, z: 0, zone: '', t: -99, offer: -99 }; let edgeT = 0;
function perchTick(f, pl) { // once a frame, while your feet are on something
  const same = perch.zone === Z.id; if (same && perch.offer < 0 && clock - perch.t < 14 && perch.y - f > 4.5) perch.offer = clock + 16;
  if (same && clock < perch.offer && f < perch.y - 1) return; // the offer is still open
  if (pl && !pl.tile && !pl.bounce && pl.r < 6 && f - Z.h(me.p.x, me.p.z) > 3) { perch.x = pl.x; perch.y = f; perch.z = pl.z; perch.zone = Z.id; perch.t = clock; perch.offer = -99; }
}
function rescue() { return perch.zone === Z.id && clock < perch.offer && perch.y - me.p.y > 3.5 && !race && !Z.hh ? { x: me.p.x, y: me.p.y, z: me.p.z, label: 'Fly back up', run: async () => {
  perch.offer = -99; sfx.chime(); burst(me.p.x, me.p.y + 1, me.p.z, '#ffe066', 30, 6); await fadeTo(() => place(perch.x, perch.y + .05, perch.z)); toast(SV.pal ? `${SV.pal.name} takes your hand and tugs you back up.` : 'A friendly breeze lifts you back up.');
} } : null; }
// You cannot simply stroll off a high edge by accident. Push for a moment, or jump, and you can.
function edge(ox, oz, l, dt) {
  if (me.air > 0 || wantJump > 0 || !l) { if (!l) edgeT = 0; return; } const [f0, a] = floorAt(ox, oz, me.p.y); if (!a || a.tile) return; const [f1] = floorAt(me.p.x, me.p.z, me.p.y); if (f0 - f1 < 2.5) { edgeT = 0; return; }
  if ((edgeT += dt) > .5) return; const dx = me.p.x - a.x, dz = me.p.z - a.z, d = Math.hypot(dx, dz) || 1, r = reachOf(a) - .03; if (d > r) { me.p.x = a.x + dx / d * r; me.p.z = a.z + dz / d * r; }
}
const reachOf = p => p.r < 4 && !p.tile && !p.bounce ? p.r + .28 : p.r; // small ledges forgive a toe over the side

// ---------- running ----------
let runT = 0; // on open ground you speed up by yourself after a second or so
const sprint = (l, dt) => { runT = l > .8 && (me.air > 0 || !me.pl || me.pl.r > 6) && !Z.room ? Math.min(2.6, runT + dt) : Math.max(0, runT - dt * 6); return 1 + clamp(runT - .9, 0, 1) * (SV.run ? .3 : .75); };

// ---------- the way across the islands ----------
let wayT = -9, wayK = '', wayAt = null;
function onward(at) { // the next island to hop to, so the arrow never points over empty sky
  if (!Z.hh || !at || race || qRings && favOf(qRings.p).s === 1 && !favOf(qRings.p).got.length) return at;
  const near = (x, z, m) => { let b = null, bd = m; for (const p of Z.plats) { const d = Math.hypot(p.x - x, p.z - z) - p.r; if (d < bd) { bd = d; b = p; } } return b; };
  const a = me.air === 0 && me.pl ? me.pl : near(me.p.x, me.p.z, 12), b = near(at.x, at.z, 7); if (!a || !b || a === b) return at; const k = Z.plats.indexOf(a) + '>' + Z.plats.indexOf(b); if (k === wayK && clock - wayT < 3) return wayAt || at; wayK = k; wayT = clock; wayAt = null;
  const D = new Map([[a, 0]]), from = new Map(), open = new Set([a]); while (open.size) { let c = null; for (const p of open) if (!c || D.get(p) < D.get(c)) c = p; open.delete(c); if (c === b) break;
    for (const p of Z.plats) { if (p === c) continue; const d = Math.hypot(p.x - c.x, p.z - c.z), gap = Math.max(0, d - p.r - c.r), up = p.top - c.top; if (gap > 8 || up > 5) continue; const n = D.get(c) + d + gap * gap * .6 + Math.max(0, up) * 2; if (n < (D.get(p) ?? 1e9)) { D.set(p, n); from.set(p, c); open.add(p); } } }
  if (!from.has(b)) return at; let p = b; while (from.get(p) !== a) p = from.get(p); if (p !== b) wayAt = { x: p.x, y: p.top, z: p.z }; return wayAt || at;
}

// ---------- which quest to follow ----------
let prefer = ''; // 'story' when you would rather follow the story than help a neighbour
const story = () => storyStep() && Z && !Z.room;
function swapGoal() { if (busy || !playing) return; if (MAGIC.seek) { MAGIC.seek = ''; hud(); return toast('You stop looking for the magic.'); } if (hunt) { hunt = null; hud(); return toast('You stop looking for the acorn.'); } if (seekT) { seekT = ''; hud(); return toast('You stop looking for the treasure.'); } if (!canSwap()) return; prefer = prefer ? '' : 'story'; hud(); sfx.page(); toast(prefer ? 'Now following the story.' : seasonGoal() ? `Now looking for the ${SEAS[SEASON].what}.` : 'Now helping the neighbours.'); }
const canSwap = () => !missionStep() && (!!MAGIC.seek || !!hunt || !!seekT || !!story() && !race && (!!seasonGoal() || !!wideGoal()));
$('goal').addEventListener('click', swapGoal);
let farT = 0; function farTick(dt) { // how far is it?
  if ((farT -= dt) > 0) return; farT = .25; const g = goal(), at = g && g.real || g && g.at, e = $('far'); if (!at || Z.room) { e.textContent = ''; return; } const d = Math.hypot(at.x - me.p.x, at.z - me.p.z), up = at.y - me.p.y; e.textContent = up > 6 && up > d ? `${Math.round(up)} steps up` : d < 5 ? up > 3 ? 'Look up!' : up < -4 ? 'Look down!' : 'Here!' : `${Math.round(d)} steps`;
}

// ---------- quizzes you can always finish ----------
async function quizTo(title, areas, need, name) { let k = await quiz(title, areas); while (k < need) { const m = need - k; if (await talk(name, `So close! That is ${k} right. ${m === 1 ? 'Just one more to get. Shall we try another one?' : `Just ${m} more to get. Shall we try some more?`}`, ['Yes, let us', 'Not now'])) return false; k += await quiz(title, shuffle(areas).slice(0, m)); } return true; }

// ---------- first steps ----------
const touchy = matchMedia('(pointer:coarse)').matches; let coach = 0, coachD = 0, coachT = 0;
function coachTick(dt) {
  if (!coach || busy || !playing) return; coachT -= dt; const st = $('stick'), j = $('jump');
  if (coach === 1) { st.classList.add('glow'); if (coachT < 0) { coachT = 6; toast(touchy ? 'Put your thumb on the round stick and push it to walk.' : 'Use the arrow keys to walk. Drag with the mouse to look around.', 5500); } coachD += me.sp * dt; if (coachD > 9) { coach = 2; coachT = .8; coachD = 0; st.classList.remove('glow'); sfx.get(); } }
  else if (coach === 2) { j.classList.add('glow'); if (coachT < 0) { coachT = 6; toast(touchy ? 'Now hold down Fly, and up you go!' : 'Now hold down the space bar, and up you go!', 5500); } if (flying) coachD += dt; if (coachD > .35) { coach = 0; j.classList.remove('glow'); sfx.yes(); toast('You are flying! Now follow the arrow to the hedgehog.', 4500); } }
}

// ---------- picture quality ----------
// If the tablet is struggling, make the picture a little simpler, one notch at a time.
const GK = 'cloudtop-picture', full = Math.min(devicePixelRatio || 1, 1.75), NOTCH = [[Math.min(full, 1.5), 2048, 1], [Math.min(full, 1.35), 1024, 1], [Math.min(full, 1), 1024, 2], [Math.min(full, 1), 0, 0], [.75, 0, 0]]; let notch = 0;
function picture(n) { notch = clamp(n, 0, NOTCH.length - 1); const [d, s, every] = NOTCH[notch]; gfxLevel(notch); dpr = d; rd.setPixelRatio(d); sun.castShadow = !!s; if (s && sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); sun.shadow.map?.dispose(); sun.shadow.map = null; } sun.shadow.autoUpdate = every < 2; resize(); slow = 0; frames = 0; try { localStorage.setItem(GK, notch); } catch { } }
function pictureTick(raw) { // 30 pictures a second (a tablet saving its battery) is fine. Slower than that is not.
  if (NOTCH[notch][2] === 2 && frames % 2) sun.shadow.needsUpdate = true; if (!playing || raw > .5 || ++frames < 120) return; slow = clamp(slow + (raw > .037 ? 1 : -.7), 0, 99); if (slow > 45 && notch < NOTCH.length - 1) picture(notch + 1);
}
let startPic = 0; try { const n = +localStorage.getItem(GK); if (n > 0) startPic = n - 1; } catch { } // give it another chance each time

// ---------- where you were ----------
let hereT = 0; function hereTick(dt) { if ((hereT -= dt) > 0 || Z.room || busy || slide || race || me.air > 0) return; hereT = 4; const s = me.safe; SV.at = [Z.id, +s.x.toFixed(1), +s.y.toFixed(2), +s.z.toFixed(1), +me.yaw.toFixed(2)]; save(); }
function comeBack() { const a = SV.at; if (!Array.isArray(a) || a[0] !== Z.id || a.length !== 5 || !a.slice(1).every(Number.isFinite) || Z.id === 'snow' && Math.abs(a[3]) < 14) return; if (Math.hypot(a[1], a[3]) > Z.R || Math.abs(Z.top(a[1], a[3], a[2]) - a[2]) > 1) return; place(a[1], a[2] + .05, a[3], a[4]); }
