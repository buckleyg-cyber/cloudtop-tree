// What has been learnt: a garden where every topic is a plant, tricky questions that come back, and a weekly note for a grown-up.
// All of it stays on the device, inside the saved story.
let today_ = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); };
const LEARN = {
  // SV.mem[topic] = [area, growth 0 to 4, thirst 0 to 3, when it is due, day last right]. Thirst 3 counts questions, 2 and 1 count days.
  due: m => m[2] === 3 ? SV.qn >= m[3] : m[2] > 0 && today_() >= m[3],
  thirsty: () => Object.entries(SV.mem).filter(([, m]) => LEARN.due(m)),
  wet: () => new Set(LEARN.thirsty().sort((a, b) => b[1][2] - a[1][2] || a[1][3] - b[1][3]).slice(0, 5).map(x => x[0])), // never show more than five at once. It should not feel like a chore
  note(q, r) {
    const t = q.tp || q.topic, a = q.ar; if (!t || !a) return; SV.qn++; const d = today_(), m = SV.mem[t] ||= [a, 0, 0, 0, 0], first = r.ok && !r.tried;
    if (first) { const wasDue = LEARN.due(m); if (m[1] < 3) m[1]++; else if (d > m[4]) m[1] = 4; m[4] = d; if (wasDue) { m[2]--; m[3] = d + (m[2] === 2 ? 1 : 3); } }
    else if (r.ok) { if (!m[2]) { m[2] = 2; m[3] = d + 1; } } else { m[1] = Math.max(0, m[1] - 1); m[2] = 3; m[3] = SV.qn + 3; }
    const mon = d - (d + 3) % 7; if (!SV.wk || SV.wk.m !== mon) { if (SV.wk) SV.wk0 = SV.wk; SV.wk = { m: mon, n: 0, ok: 0, d: [], miss: [], up: [] }; } const w = SV.wk; w.n++; if (first) w.ok++; if (!w.d.includes(d)) w.d.push(d); if (!r.ok) w.miss = [{ t, q: String(q.q || '').slice(0, 160), w: String(q.why || (q.a ? `The answer is ${q.a}.` : '')).slice(0, 220), pic: q.pic || q.kind ? 1 : 0 }, ...w.miss.filter(x => x.t !== t)].slice(0, 5); if (first && m[1] > 2 && !w.up.includes(t)) w.up = [t, ...w.up].slice(0, 6); save();
  },
  again(area, short, only) { // a topic that was tricky, if one is ready to come back
    const l = clamp(SV.level + (SV.rate[area] || 0), 0, 3), L = only ? [only] : shuffle(LEARN.thirsty().filter(([, m]) => m[0] === area).map(x => x[0])); for (const t of L) { let q = QB.topic(area, l, short, t); if (!q && only) for (const k of [l - 1, l + 1, l - 2, l + 2, l - 3, l + 3]) if (k >= 0 && k < 4 && (q = QB.topic(area, k, short, t))) break; if (q) return { ...q, ar: area, tp: t, topic: only ? t : `${t}. Let us try one of these again.` }; } return null;
  },
  STAGE: ['Seed', 'Sprout', 'Bud', 'In flower', 'Blooming'],
  state: (m, dry) => dry ? 'Thirsty! Tap to water it' : m[2] ? m[2] === 3 ? 'Resting for a moment' : 'Resting until another day' : LEARN.STAGE[m[1]],
  hue: t => { let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 997; return ['#ff7ab0', '#ffb84a', '#b48aff', '#6fc8ff', '#ff8a6a', '#ffe066'][h % 6]; },
  pic(t, m, dry) { const g = m[1], c = LEARN.hue(t), green = dry ? '#a8a070' : '#6cc46a', top = [44, 36, 26, 17, 13][g]; return `<svg viewBox="0 0 48 60" aria-hidden="true"><path d="M10 46h28l-3 13H13z" fill="#c8744a"/><path d="M8 43h32v5H8z" fill="#e0905a"/>${g ? `<path d="M24 44V${top}" stroke="${green}" stroke-width="3" fill="none"/><path d="M24 40q-10 0-11-8 9-1 11 8zM24 37q10 0 11-8-9-1-11 8z" fill="${green}"/>` : '<ellipse cx="24" cy="42" rx="4" ry="3" fill="#6b4426"/>'}${g === 2 ? `<ellipse cx="24" cy="${top}" rx="5" ry="7" fill="${c}"/>` : ''}${g > 2 ? [0, 1, 2, 3, 4].map(i => `<circle cx="${24 + Math.sin(i * 1.257) * (g > 3 ? 8 : 6)}" cy="${top - Math.cos(i * 1.257) * (g > 3 ? 8 : 6)}" r="${g > 3 ? 6 : 4.6}" fill="${c}"/>`).join('') + `<circle cx="24" cy="${top}" r="4.500" fill="#fff6c8"/>` : ''}${dry ? '<path d="M41 6c4 6 5 8 5 10a5 5 0 0 1-10 0c0-2 1-4 5-10z" fill="#6fc8ff"/>' : ''}</svg>`; },
  // ---------- the garden page ----------
  async page() { while (true) {
    const E = Object.entries(SV.mem), D = LEARN.wet(), th = D.size, p = panel(`<div class="top"><h2>My garden</h2><button class="btn go" data-v="x">Close</button></div><p>${!E.length ? 'Nothing is planted yet. Every time you meet a new sort of question, a seed goes in here. Get it right and it grows.' : th ? `${th === 1 ? 'One plant is' : `${th} plants are`} thirsty. Answer one question to water ${th === 1 ? 'it' : 'each one'}.` : 'Nobody is thirsty. Tap any plant to help it grow.'}</p>${Object.entries({ maths: 'Maths', english: 'English', world: 'Science and the world' }).map(([a, n]) => { const L = E.filter(([, m]) => m[0] === a).sort((x, y) => D.has(y[0]) - D.has(x[0]) || y[1][1] - x[1][1]); return L.length ? `<h3>${n}</h3><div class="plants">${L.map(([t, m]) => `<button class="plant ${D.has(t) ? 'dry' : ''}" data-v="${esc(t)}">${LEARN.pic(t, m, D.has(t))}<span><b>${esc(t)}</b><small>${LEARN.state(m, D.has(t))}</small></span></button>`).join('')}</div>` : ''; }).join('')}`, 'wide'), v = await click(p, '[data-v]'); if (v === 'x') return;
    const m = SV.mem[v]; if (!m) return; const dry = D.has(v), q = LEARN.again(m[0], false, v) || LEARN.again(m[0], true, v); if (!q) { toast('Try this one again when you change how tricky the questions are.'); continue; } const b = panel(`<div class="top"><h2>${dry ? 'Water it' : 'Help it grow'}</h2></div><div></div>`, 'wide quiz'), r = await ask(b.lastChild, q); adapt(m[0], r.ok && !r.tried); if (r.ok && dry) { coins(2); sfx.chime(); toast('Glug, glug! It looks better already. 2 petals.'); } if (Z.id === 'tree') refresh();
  } },
  // ---------- the note for a grown-up ----------
  CHAT: ['Ask what the strangest thing in the Tree was this week.', 'Ask who needed help, and what happened in the end.', 'Ask for a riddle. There is a whole board of them near the Tree.', 'Ask to be shown round the treehouse.'],
  week(w, title) {
    if (!w || !w.n) return ''; const pc = Math.round(w.ok / w.n * 100), m = w.miss.find(x => !x.pic && x.q.length < 130) || w.miss[0];
    return `<h3>${title}</h3><p>${esc(SV.name || 'Your child')} played on ${w.d.length === 1 ? 'one day' : `${w.d.length} days`}, answered ${w.n} question${w.n === 1 ? '' : 's'} and got ${pc}% right first time.</p>${w.up.length ? `<p><b>Going well:</b> ${esc(w.up.join(', '))}.</p>` : ''}${w.miss.length ? `<p><b>Still tricky:</b> ${esc(w.miss.map(x => x.t).join(', '))}. These will come back in the game by themselves.</p>` : ''}<p><b>To talk about at tea:</b> ${m ? m.pic || m.q.length >= 130 ? `${esc(m.t)}. ${esc(m.w)}` : `"${esc(m.q)}" ${esc(m.w)}` : LEARN.CHAT[w.m % 4]}</p>`;
  },
  grown: () => `<div class="keep">${LEARN.week(SV.wk, 'This week') + LEARN.week(SV.wk0, 'The week before') || '<h3>This week</h3><p>No questions answered yet. Come back after a play, and there will be a short note here.</p>'}<p class="dim">This note never leaves the device.</p></div>`,
  // ---------- the flower bed by the Tree ----------
  bed(K) { const { Z, S, deco } = K; if (Z.id !== 'tree') return; const d = S.garden = clearSpot(Z, 26, 0, 5), a = Math.atan2(-d.x, -d.z); d.r = a; for (const [x, z, w, l] of [[0, -1.7, 6, .24], [0, 1.7, 6, .24], [-3, 0, .24, 3.6], [3, 0, .24, 3.6]]) deco.push(...at([P('box', '#a8744a', x, .2, z, w, .44, l)], d.x, Z.h(d.x, d.z), d.z, 1, a)); deco.push(...at([P('box', '#6a4630', 0, .08, 0, 5.8, .24, 3.3), P('cyl', '#8a5a3c', 3.5, .8, 1.9, .16, 1.6, .16), P('box', '#ffe9a0', 3.5, 1.5, 1.98, 1.5, .7, .1)], d.x, Z.h(d.x, d.z), d.z, 1, a)); },
  refresh() {
    if (Z.id !== 'tree' || !Z.spots.garden) return; const d = Z.spots.garden, D = LEARN.wet(), E = Object.entries(SV.mem).sort((a, b) => D.has(b[0]) - D.has(a[0]) || b[1][1] - a[1][1]).slice(0, 18), parts = []; E.forEach(([t, m], i) => { const x = -2.4 + i % 6 * .96, z = -1 + Math.floor(i / 6) * 1, g = m[1], h = [.12, .4, .75, 1.05, 1.35][g], dry = D.has(t), c = dry ? '#b8a878' : LEARN.hue(t), gr = dry ? '#a8a070' : '#5fb85a'; parts.push(P('sph', '#5a3a26', x, .22, z, .5, .2, .5)); if (g) parts.push(P('cyl', gr, x, .2 + h / 2, z, .07, h, .07), P('sph', gr, x - .14, .2 + h * .45, z, .3, .09, .16, 0, 0, .5), P('sph', gr, x + .14, .2 + h * .6, z, .3, .09, .16, 0, 0, -.5)); if (g === 2) parts.push(P('sph', c, x, .25 + h, z, .2, .3, .2)); if (g > 2) { const r = g > 3 ? .24 : .17; for (let k = 0; k < 6; k++) parts.push(P('sph', c, x + Math.sin(k * 1.047) * r, .25 + h, z + Math.cos(k * 1.047) * r, r * 1.25, .12, r * 1.25)); parts.push(P('sph', '#fff2a8', x, .3 + h, z, r, .16, r)); } });
    const m = grp(d.x, Z.h(d.x, d.z), d.z); m.rotation.y = d.r; if (parts.length) m.add(merge(parts, soft)); const l = sprite(SV.name ? `${SV.name}'s garden` : 'My garden', { h: .6 }); l.position.set(0, 2.7, 0); m.add(l); Z.g.add(m); homeless.push(m);
  },
};
{ const a0 = ask, n0 = nextQ, r0 = refresh ; let back = 0;
  ask = (box, q, o) => a0(box, q, o).then(r => { LEARN.note(q, r); return r; });
  nextQ = (area, tier) => { const q = !back && LEARN.again(area, tier === 0); back = !!q; return q || { ...n0(area, tier), ar: area }; }; // never two old ones in a row
  refresh = () => { r0(); LEARN.refresh(); };
}
