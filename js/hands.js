// Hands: two thumbs at once, and tapping a person or a thing to fly over to it.
// Safari sends no "click" for a second finger while the first is still on the glass, so a button that waits for a click is dead while you walk.
const GRIP = {
  // these buttons work the moment a finger lands, whatever the other hand is doing. The click is kept for a mouse or a keyboard
  quick(id, fn) { const b = $(id); b.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); b.classList.add('down'); fn(); }, { passive: false }); for (const n of ['touchend', 'touchcancel']) b.addEventListener(n, e => { if (e.cancelable) e.preventDefault(); b.classList.remove('down'); }, { passive: false }); },
  fingers: new Map(), QUICK: 'canvas,#stickZone,#act,#run,#jump,input,textarea,select',
};
GRIP.quick('act', () => act()); GRIP.quick('run', () => setRun());
// every other button: if two fingers were down, press it ourselves
addEventListener('touchstart', e => { for (const t of e.changedTouches) GRIP.fingers.set(t.identifier, { x: t.clientX, y: t.clientY, two: false }); if (e.touches.length > 1) for (const f of GRIP.fingers.values()) f.two = true; }, { passive: true, capture: true });
document.addEventListener('touchend', e => { for (const t of e.changedTouches) { const f = GRIP.fingers.get(t.identifier), el = t.target; GRIP.fingers.delete(t.identifier); if (!f || !f.two || e.defaultPrevented || !el.isConnected || !el.closest || el.closest(GRIP.QUICK) || Math.hypot(t.clientX - f.x, t.clientY - f.y) > 14 || !el.closest('button,a,summary,#goal')) continue; if (e.cancelable) e.preventDefault(); el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: t.clientX, clientY: t.clientY })); } if (!e.touches.length) GRIP.fingers.clear(); }, { passive: false });
addEventListener('touchcancel', e => { for (const t of e.changedTouches) GRIP.fingers.delete(t.identifier); }, { passive: true });

// ---------- tap a person or a thing, and fly to it ----------
const AUTO = {
  t: null, last: 0, air: false, p_: V(0, 0, 0), BUSY: ['sneak', 'tail', 'chase', 'rescue'],
  ring: (() => { const m = new T.Mesh(new T.RingGeometry(.82, 1, 36).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide, fog: false })); m.visible = false; scene.add(m); return m; })(),
  stop() { AUTO.t = null; AUTO.air = false; },
  // not in the middle of a race, a game or anything where the flying is the puzzle
  free: () => playing && !busy && !slide && !view && !race && !cart && !seat && !hs && !photo && !decor && !bubble && !(op && !op.won && AUTO.BUSY.includes(op.kind)) && !(Z.id === 'snow' && SV.q === 11) && !(Z.slabs && SV.sg === 16),
  all() {
    actions(); const L = (actions.all || []).filter(a => Math.hypot(a.x - me.p.x, a.z - me.p.z) < 50), add = (p, o) => { if (p && !L.some(a => Math.hypot(a.x - p.x, a.z - p.z) < 1 && Math.abs(a.y - p.y) < 3)) L.push({ x: p.x, y: p.y, z: p.z, r: 3, ...o }); };
    const g = goal(); if (g && g.at) add({ x: g.at.x, y: g.at.y ?? Z.top(g.at.x, g.at.z), z: g.at.z }, { goal: 1 }); for (const i of items) { const p = i.m.position, t = Z.top(p.x, p.z, me.p.y + 1); if (Math.abs(i.y - .9 - t) < .9) add({ x: p.x, y: t, z: p.z }, { r: 1.1, item: i }); } return L;
  },
  seen(a, y) { const c = cam.position, d = Math.hypot(a.x - c.x, y - c.y, a.z - c.z); for (let k = 1; k < d - 1.5; k += .6) { const f = k / d, x = c.x + (a.x - c.x) * f, h = c.y + (y - c.y) * f, z = c.z + (a.z - c.z) * f; if (Z.trunk && h < TOP && Math.hypot(x, z) < TR(h) - .2 || Z.solids.some(s => s.r > .8 && h < s.top && h > (s.bot ?? -99) && Math.hypot(s.x - x, s.z - z) < s.r && Math.hypot(s.x - a.x, s.z - a.z) > s.r + 1.6)) return false; } return true; },
  pick(px, py) { // what is under this finger?
    const at = (x, y, z) => { const v = AUTO.p_.set(x, y, z).project(cam); return v.z > 1 ? null : [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }; let best = null, bs = 1e9;
    for (const a of AUTO.all()) { const d = Math.hypot(a.x - me.p.x, a.z - me.p.z), lo = at(a.x, a.y + .2, a.z), hi = lo && at(a.x, a.y + (a.goal ? 4.5 : a.item ? 1.6 : 2.3), a.z); if (!hi) continue; const k = clamp((py - hi[1]) / (lo[1] - hi[1] || 1), 0, 1), off = Math.hypot(px - hi[0] - (lo[0] - hi[0]) * k, py - hi[1] - (lo[1] - hi[1]) * k), wide = Math.max(34, Math.min(80, (lo[1] - hi[1]) * .45)); if (off > wide) continue; const s = off / wide * 20 + d; if (s < bs && AUTO.seen(a, a.y + 1.4)) { bs = s; best = a; } }
    return best;
  },
  tap(x, y) {
    if (!AUTO.free()) return; const a = AUTO.pick(x, y); AUTO.stop(); if (!a) return; if (a.y - me.p.y > 3) return toast('That is higher up. Hold down Fly to get there.');
    if (Z.hh && floorAt(a.x, a.z, a.y + .5)[1] !== floorAt(me.p.x, me.p.z, me.p.y)[1]) return toast('That is on another island. Hold down Fly to flutter across.');
    AUTO.t = a; AUTO.near = 1e9; AUTO.idle = 0; AUTO.time = 0; AUTO.last = clock; AUTO.far = Math.hypot(a.x - me.p.x, a.z - me.p.z); tone(660, .1, .06, 'triangle'); tone(880, .12, .05, 'triangle', .07);
  },
  now() { const t = AUTO.t; if (t.item) return items.includes(t.item) ? t : null; if (!t.label) return t; let b = null, d = 9; actions(); for (const a of actions.all) { const e = Math.hypot(a.x - t.x, a.z - t.z); if (a.label === t.label && e < d) { d = e; b = a; } } return b; }, // people wander, so look again
  arrive(a) { AUTO.stop(); me.yaw = Math.atan2(a.x - me.p.x, a.z - me.p.z); nowAct = a.run ? a : actions(); if (nowAct && Math.hypot(nowAct.x - a.x, nowAct.z - a.z) > 3) nowAct = null; if (nowAct) act(); },
  async hop(a, item) { AUTO.stop(); sfx.chime(); burst(me.p.x, me.p.y + 1, me.p.z, '#ffe066', 24, 5); busy++; const d = Math.hypot(a.x - me.p.x, a.z - me.p.z) || 1, k = item ? 0 : Math.max(1, a.r * .6) / d, x = a.x + (me.p.x - a.x) * k, z = a.z + (me.p.z - a.z) * k; await fadeTo(() => place(x, Z.top(x, z, a.y + 1) + .05, z)); busy--; if (!item) AUTO.arrive(a); }, // if anything is in the way, sparkle past it
  // which way to push, as if a thumb were on the joystick
  steer() {
    const dt = clamp(clock - AUTO.last, 0, .05); AUTO.last = clock; if (!AUTO.free()) { AUTO.stop(); return null; } const a = AUTO.now(); if (!a) { AUTO.stop(); return null; } AUTO.t.x = a.x; AUTO.t.z = a.z; const item = AUTO.t.item, dx = a.x - me.p.x, dz = a.z - me.p.z, d = Math.hypot(dx, dz), low = Math.abs(a.y - me.p.y) < 2.4;
    if (!item && low && d < Math.max(1.3, a.r * .6)) { AUTO.arrive(a); return null; }
    AUTO.time += dt; if (d < AUTO.near - .2) { AUTO.near = d; AUTO.idle = 0; } else AUTO.idle += dt; if (AUTO.idle > 1.6 || AUTO.time > 3 + AUTO.far / 4) { if (!item && low && d < a.r) AUTO.arrive(a); else AUTO.hop(a, item); return null; }
    let x = dx / (d || 1), z = dz / (d || 1), side = null, sd = 5; const block = (sx, sz, r) => { const ox = sx - me.p.x, oz = sz - me.p.z, along = ox * x + oz * z, off = ox * z - oz * x; if (along > -r * .4 && along - r < sd && along < d && Math.abs(off) < r + .7 && Math.hypot(sx - a.x, sz - a.z) > r + .5) { sd = along - r; side = [ox, oz, off, r]; } }; // go round whatever is in front
    for (const s of Z.solids) if (me.p.y < s.top && me.p.y > (s.bot ?? -99)) block(s.x, s.z, s.r); if (Z.trunk && me.p.y < TOP - .3) block(0, 0, TR(me.p.y) + .5);
    if (side) { const [ox, oz, off, r] = side, e = Math.hypot(ox, oz) || 1, s = off > 0 ? -1 : 1, tx = -oz / e * -s, tz = ox / e * -s, k = clamp((e - r - .6) / 3, -.3, 1); x = tx + ox / e * k; z = tz + oz / e * k; const l = Math.hypot(x, z) || 1; x /= l; z /= l; }
    AUTO.air = !Z.room && !Z.info.swim && d > (AUTO.air ? 4 : 8); if (AUTO.air) { const want = Math.max(floorAt(me.p.x, me.p.z, me.p.y)[0], a.y) + 2.3; if (me.air === 0) { me.p.y += .08; sfx.flap(); } me.air = Math.max(me.air, .2); me.vy = clamp((want - me.p.y) * 3.2, -3, 4.5); wings = wingMax(); } else if (me.air > 0) me.vy = Math.max(me.vy, -4.5);
    const k = clamp(d / 2.5, .5, 1), s = Math.sin(camYaw), c = Math.cos(camYaw); return [(c * x - s * z) * k, (-s * x - c * z) * k, k];
  },
  show() { // a gold ring under whatever the pink button is about, or whatever you are flying to
    const a = AUTO.t || nowAct, m = AUTO.ring; m.visible = !!a && playing && !busy && !view && !slide && Math.hypot(a.x - me.p.x, a.z - me.p.z) > .5; if (!m.visible) return; if (a.x !== AUTO.rx || a.z !== AUTO.rz) { AUTO.rx = a.x; AUTO.rz = a.z; const s = Z.solids.find(s => s.r < 3 && Math.hypot(s.x - a.x, s.z - a.z) < .5); AUTO.size = s ? s.r + .35 : .95; } m.position.set(a.x, a.y + .09, a.z); m.scale.setScalar(AUTO.size * (1 + Math.sin(clock * 5) * .04)); m.material.opacity = AUTO.t ? .95 : .55;
  },
};
{ const s0 = steer, w0 = walk, h0 = hereTick; steer = () => { const v = s0(); if (!AUTO.t) return v; if (v[2] > 0 || wantJump > 0) { AUTO.stop(); return v; } return AUTO.steer() || [0, 0, 0]; }; walk = dt => { w0(dt); if (AUTO.t && AUTO.air) flying = true; }; hereTick = dt => { h0(dt); AUTO.show(); }; }
{ let t0 = 0, x0 = 0, y0 = 0, n = 0; const down = e => { t0 = performance.now(); x0 = e.clientX; y0 = e.clientY; n = e.currentTarget === canvas ? touches.size : touches.size + (joy.id === e.pointerId ? 1 : 2); }, up = e => { if (n === 1 && performance.now() - t0 < 300 && Math.hypot(e.clientX - x0, e.clientY - y0) < 12) AUTO.tap(e.clientX, e.clientY); }; for (const el of [canvas, zone]) { el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); } } // a quick tap counts over the joystick corner too
