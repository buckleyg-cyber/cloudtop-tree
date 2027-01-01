// Playing without the internet. The whole game is kept on the device as one complete set, so old and new files are never mixed.
// V must match the ?v= number in index.html. Raising it is what tells every device that there is a new version.
const V = 2, NAME = n => 'cloudtop-v' + n, PAGE = new URL('./', location).href;

self.addEventListener('install', e => e.waitUntil((async () => {
  const get = async u => { const r = await fetch(new Request(u, { cache: 'reload' })); if (!r.ok) throw new Error(r.status + ' ' + u); return r; };
  const page = await get(PAGE + '?v=' + V), html = await page.clone().text(), sheet = html.match(/href="(style\.css\?v=(\d+))"/);
  if (!sheet || +sheet[2] !== V) throw new Error('The page has not caught up yet'); // the browser will try again later
  const css = await (await get(new URL(sheet[1], PAGE))).text();
  const files = new Set([...html.matchAll(/(?:src|href)="([^":#]+)"/g), ...css.matchAll(/url\(([^)"':]+)\)/g)].map(m => new URL(m[1], PAGE).href));
  const c = await caches.open(NAME(V)), all = [...files], work = async () => { for (let u; (u = all.pop());) await c.put(u, await get(u)); };
  await Promise.all([1, 2, 3, 4, 5, 6].map(work)); await c.put(PAGE, page); // the page goes in last, and marks the set as complete
  await self.skipWaiting();
})().catch(async e => { await caches.delete(NAME(V)); throw e; }))); // never leave half a set behind

self.addEventListener('activate', e => e.waitUntil((async () => {
  // keep the last version too, for a page that is still loading it
  const old = (await caches.keys()).filter(k => /^cloudtop-v\d+$/.test(k)).sort((a, b) => b.slice(10) - a.slice(10)); await Promise.all(old.slice(2).map(k => caches.delete(k)));
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(PAGE)) return;
  e.respondWith((async () => {
    if (r.mode === 'navigate') return /^(index\.html)?$/.test(new URL(r.url).pathname.slice(new URL(PAGE).pathname.length)) && await (await caches.open(NAME(V))).match(PAGE, { ignoreVary: true }) || fetch(r);
    return await caches.match(r, { ignoreVary: true }) || fetch(r);
  })());
});

self.addEventListener('message', async e => { if (e.data === 'ready?') e.ports[0]?.postMessage(!!await (await caches.open(NAME(V))).match(PAGE)); });
