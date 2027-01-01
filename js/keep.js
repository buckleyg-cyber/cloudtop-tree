// Keeping the stories safe. Safari may clear what a website has saved if nobody visits it for about a week, but it leaves
// a game on the Home Screen alone. A Home Screen copy starts with an empty book, so the title page also accepts a save code.
const SHELF = KEY + '-shelf';
const KEEP = {
  app: () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches,
  pad: () => /iPad|iPhone|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1,
  // the family code travels too, so the new copy can play together straight away
  code: () => btoa(unescape(encodeURIComponent(JSON.stringify({ ...SV, fam: store.get('cloudtop-family') || undefined })))),
  read(t) { try { const s = JSON.parse(decodeURIComponent(escape(atob(t.replace(/\s+/g, ''))))); return s && s.v === 1 && ZI[s.zone] && typeof s.q === 'number' ? s : null; } catch { return null; } },
  // ---------- the shelf: other stories on this device ----------
  shelf() { try { const a = JSON.parse(localStorage.getItem(SHELF)); return Array.isArray(a) ? a.filter(s => s && s.v === 1 && typeof s.q === 'number') : []; } catch { return []; } },
  put(a) { try { localStorage.setItem(SHELF, JSON.stringify(a)); return true; } catch { return false; } },
  shelve() { return SV.q < 2 && SV.coins < 10 ? true : KEEP.put([SV, ...KEEP.shelf()]); }, // a story that has barely begun is not worth keeping
  open(i) { const a = KEEP.shelf(), s = a[i]; if (!s) return; a.splice(i, 1); if (hasSave && !(SV.q < 2 && SV.coins < 10)) a.unshift(SV); if (!KEEP.put(a)) return; SV = sound(s); hasSave = true; bakT = 0; save(); begin(false); },
  about: s => `${s.name ? esc(s.name) : 'A little fairy'}. ${[9, 12, 15, 19].filter(n => s.q > n).length} of 4 wish-blossoms, ${(s.acorns || []).length} golden acorns`,
  // ---------- pages on the title screen ----------
  sheet(html) { const b = $('titleBtns'); b.innerHTML = `<div class="keep">${html}</div>`; b.querySelector('[data-back]').onclick = () => titleScreen(); return b; },
  stories() { const a = KEEP.shelf(), b = KEEP.sheet(`<h3>Other stories</h3>${a.map((s, i) => `<div class="shelf"><p>${KEEP.about(s)}</p><button class="btn go" data-i="${i}">Open</button></div>`).join('')}<div class="row"><button class="btn" data-back>Go back</button></div>`); b.querySelectorAll('[data-i]').forEach(x => x.onclick = () => KEEP.open(+x.dataset.i)); },
  enter() {
    const b = KEEP.sheet('<label for="keepIn">Paste the save code here</label><textarea id="keepIn" spellcheck="false" autocapitalize="off" autocorrect="off"></textarea><p id="keepMsg" role="status">On the other copy of the game, open the acorn menu, then For grown-ups, then Copy code.</p><div class="row"><button class="btn" data-back>Go back</button><button class="btn go" data-ok>Open this story</button></div>');
    b.querySelector('[data-ok]').onclick = () => { const s = KEEP.read($('keepIn').value); if (!s) { $('keepMsg').textContent = 'That code does not look right. Copy all of it, from the first letter to the last.'; return; } if (hasSave && !KEEP.shelve()) { $('keepMsg').textContent = 'There is no room on this device for another story.'; return; } const f = s.fam; delete s.fam; SV = sound(s); hasSave = true; bakT = 0; save(); if (f && NET.ok(f) && !NET.code) NET.use(f); begin(false); };
  },
  how: '<ol><li>Tap <b>Copy code</b> below.</li><li>In Safari, tap Share, and then <b>Add to Home Screen</b>.</li><li>Open the game from its new picture, and tap <b>I have a save code</b>. Paste the code in.</li></ol><p id="keepMsg" role="status">Safari can clear saved games that nobody has opened for about a week. The Home Screen copy is not affected. Keep the code private, because it holds your family code too.</p><textarea id="keepOut" readonly aria-label="Save code"></textarea>',
  wire(b) { $('keepOut').value = KEEP.code(); b.querySelector('[data-ok]').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText($('keepOut').value); ok = true; } catch { $('keepOut').select(); try { ok = document.execCommand('copy'); } catch { } } $('keepMsg').textContent = ok ? 'Copied. Now open the other copy of the game and paste it in.' : 'Press and hold the code, and choose Select All, then Copy.'; }; },
  safe() { KEEP.wire(KEEP.sheet(`<h3>For a grown-up</h3>${KEEP.how}<div class="row"><button class="btn" data-back>Go back</button><button class="btn go" data-ok>Copy code</button></div>`)); },
  async page() { const p = panel(`<div class="top"><h2>For grown-ups</h2><button class="btn go" data-v="x">Go back</button></div>${LEARN.grown()}<div class="keep"><h3>How scary: ${SCARE[SPK.lv()][0]}</h3><p>Each child picks their own: Cosy, Spooky or Very spooky. It changes only their story. Nobody is ever hurt, nothing is ever lost, and there are no flashing lights. Change it in the acorn menu, under Spooky things.</p></div><div class="keep"><h3>Keep this story safe</h3>${KEEP.how}<div class="row"><button class="btn go" data-ok>Copy code</button></div></div>`, 'wide'); KEEP.wire(p); await click(p, '[data-v]'); },
};
{ const t0 = titleScreen; titleScreen = () => {
  t0(); const add = (t, f) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = t; b.onclick = f; $('titleBtns').append(b); };
  if (KEEP.shelf().length) add('Other stories', KEEP.stories); if (!hasSave) add('I have a save code', KEEP.enter); else if (KEEP.pad() && !KEEP.app()) add('Keep this story safe', KEEP.safe);
}; }
try { navigator.storage?.persist?.().catch(() => 0); } catch { }
// If the tablet takes the picture away to save memory, it usually gives it back. If not, save and start the page again.
let glLost = 0; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (playing) save(); clearTimeout(glLost); glLost = setTimeout(() => document.hidden ? document.addEventListener('visibilitychange', () => location.reload(), { once: true }) : location.reload(), 4000); });
canvas.addEventListener('webglcontextrestored', () => { clearTimeout(glLost); if (Z) toast('Welcome back'); });
