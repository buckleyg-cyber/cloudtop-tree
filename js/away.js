// Playing away from home: keep the whole game on this device (see sw.js), and say when it is ready.
const AWAY = {
  can: 'serviceWorker' in navigator && location.protocol !== 'file:', ready: false, reg: null,
  async ask() { const w = navigator.serviceWorker.controller || AWAY.reg?.active; if (!w) return; const c = new MessageChannel(); c.port1.onmessage = e => { AWAY.ready = !!e.data; AWAY.show(); }; w.postMessage('ready?', [c.port2]); },
  words: () => !AWAY.can ? '' : AWAY.ready ? 'Ready to play without the internet.' : navigator.onLine === false ? '' : 'Getting ready to play without the internet…',
  show() { const b = $('titleBtns'); if (!b || playing || b.querySelector('.keep')) return; let p = $('away'); if (!p) { p = document.createElement('p'); p.id = 'away'; p.setAttribute('role', 'status'); } if (p.parentNode !== b) b.append(p); p.textContent = AWAY.words(); },
  async start() {
    if (!AWAY.can) return; const sw = navigator.serviceWorker, had = !!sw.controller;
    // A new version has arrived. Take it at once if the title page is showing, and otherwise the next time the game is opened.
    sw.addEventListener('controllerchange', () => { AWAY.ask(); if (had && !playing && !$('title').hidden && !document.querySelector('.keep')) location.reload(); });
    try { AWAY.reg = await sw.register('sw.js', { updateViaCache: 'none' }); await sw.ready; AWAY.ask(); if (had && navigator.onLine !== false) AWAY.reg.update().catch(() => 0); } catch { AWAY.can = false; } AWAY.show();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && navigator.onLine !== false) AWAY.reg?.update().catch(() => 0); });
  },
};
AWAY.start();
