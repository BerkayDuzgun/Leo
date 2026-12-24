/* Çevrimdışı çalışma. İki kural:
   - Sitenin kendi dosyaları: önce internet, 4 saniyede yanıt gelmezse saklanan kopya. Böylece yeni sürüm hemen görünür.
   - Sürüm numaralı kütüphaneler ve dokular (CDN): bir kez indirilir, hep saklanan kopyadan gelir.
   Uydu verisi (CelesTrak, GitHub kopyası) burada saklanmaz; sayfa onu kendi veritabanında (IndexedDB) tutar. */
const SITE = 'leo-site-2', CDN = 'leo-cdn-1', SCOPE = new URL('./', self.location).href;
const CDN_HOST = /^(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)$/;
const EXTRA = ['manifest.webmanifest', 'js/data/history.js', 'data/manifest.json', 'data/yakin.csv', 'data/desert-gain.png', 'data/sea-ice-0.png', 'data/sea-ice-1.png', 'data/sea-ice-2.png', 'data/sea-ice-3.png', 'data/snow-0.png', 'data/snow-1.png', 'data/snow-2.png', 'data/snow-3.png', 'docs/img/app-192.png', 'fonts/ibm-plex-sans-400-latin.woff2', 'fonts/ibm-plex-sans-400-latin-ext.woff2', 'fonts/ibm-plex-mono-400-latin.woff2', 'fonts/saira-semi-condensed-600-latin.woff2', 'fonts/saira-semi-condensed-600-latin-ext.woff2', 'fonts/saira-semi-condensed-700-latin.woff2', 'fonts/saira-semi-condensed-700-latin-ext.woff2'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(SITE), r = await fetch('./', { cache: 'reload' }); if (!r.ok) throw new Error('index');
  const html = await r.clone().text(), own = ownOf(html), cdn = [...html.matchAll(/src="(https:\/\/cdnjs[^"]+)"/g)].map(m => m[1]);
  await c.addAll(own); await c.put(SCOPE, r); // sayfa en son: biri inmezse kurulum sonra yeniden denenir, çevrimdışı eski sürüm bozulmadan açılır
  // Önceki sürümün adında özet olan paketleri silinir
  for (const q of await c.keys()) { const f = q.url.slice(SCOPE.length); if (/^(js|css)\/\w+\.[0-9a-f]{10}\.\w+$/.test(f) && !own.includes(f)) await c.delete(q); }
  await Promise.allSettled(EXTRA.map(u => c.add(u))); await keep(cdn);
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('leo-') && k !== SITE && k !== CDN) await caches.delete(k);
  await self.clients.claim();
})()));
const ownOf = html => [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]);
// Yeni sayfa, kullandığı bütün dosyalar saklandıktan sonra eskisinin yerine geçer: bağlantı arada koparsa çevrimdışı açılış yarım kalmaz
async function savePage(r) {
  const c = await caches.open(SITE), miss = []; for (const u of ownOf(await r.clone().text())) if (!await c.match(u)) miss.push(u);
  await c.addAll(miss); await c.put(SCOPE, r);
}
async function keep(urls) {
  const c = await caches.open(CDN);
  await Promise.allSettled(urls.filter(u => CDN_HOST.test(new URL(u).hostname)).slice(0, 80).map(async u => { if (await c.match(u, { ignoreVary: true })) return; const r = await fetch(u, { mode: 'cors', credentials: 'omit' }); if (r.ok) await c.put(u, r); }));
}
// Sayfanın ilk ziyarette, sw.js devreye girmeden indirdiği kendi dosyaları (ör. seçilen dilin sözlüğü)
const keepOwn = async urls => { const c = await caches.open(SITE); await Promise.allSettled(urls.filter(u => u.startsWith(SCOPE)).slice(0, 40).map(async u => { if (!await c.match(u, { ignoreSearch: true })) await c.add(u); })); };
self.addEventListener('message', e => { if (e.data?.type === 'keep' && Array.isArray(e.data.urls)) e.waitUntil(Promise.all([keep(e.data.urls), keepOwn(e.data.urls)])); });

// Sürüm taşıyan adres (js/i18n/de.js?v=…): yenisi saklanınca aynı dosyanın eski sürümleri silinir, önbellek her yayında büyümesin
async function putOnly(c, req, r) { await c.put(req, r); if (new URL(req.url).search) for (const o of await c.keys(req, { ignoreSearch: true })) if (o.url !== req.url) await c.delete(o); }
async function siteFirst(req, e) {
  const c = await caches.open(SITE), key = req.mode === 'navigate' ? SCOPE : req, old = () => c.match(key, { ignoreSearch: true });
  let to; const net = fetch(req);
  e.waitUntil(net.then(r => r.ok && r.type === 'basic' && (req.mode === 'navigate' ? savePage(r.clone()) : putOnly(c, req, r.clone()))).catch(() => {}));
  try { return await Promise.race([net, new Promise((_, no) => { to = setTimeout(no, 4000, new Error('yavaş')); })]); }
  catch { return (await old()) || net; } finally { clearTimeout(to); }
}
async function cdnFirst(req) {
  const c = await caches.open(CDN), hit = await c.match(req.url, { ignoreVary: true }); if (hit) return hit;
  const r = await fetch(req); if (r.ok && r.type === 'cors') c.put(req.url, r.clone()).catch(() => {}); return r;
}
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || q.headers.has('range')) return;
  if (u.origin === self.location.origin) { if (!u.pathname.startsWith('/__') && (q.mode !== 'navigate' || q.url.split(/[?#]/)[0] === SCOPE || u.pathname.endsWith('/index.html'))) e.respondWith(siteFirst(q, e)); }
  else if (CDN_HOST.test(u.hostname)) e.respondWith(cdnFirst(q));
});
