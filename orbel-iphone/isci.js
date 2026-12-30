const SURUM = 'eda56121ff';
/* simge: beyaz kadran */
/* Uygulama, cihazda çözülmüş kopyasından açılır; internet gerekmez. Kopya yoksa kurulum sayfası gelir. */
const KOK = new URL('./', self.location).href, DURUM = 'orbeltel-durum', KABUK = ['', 'kilit.js', 'manifest.webmanifest', 'simge/180.png', 'simge/192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(DURUM).then(c => c.addAll(KABUK.map(u => new Request(KOK + u, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
const kurulu = async () => { const r = await (await caches.open(DURUM)).match(KOK + 'surum'); return r ? r.text() : ''; };
self.addEventListener('activate', e => e.waitUntil(self.clients.claim().then(async () => {
  const s = await kurulu(); if (!s || s === SURUM) return;
  const eski = s === '20d3fdce6f' || s === 'ccb458495f'; /* bu iki sürüm haber almayı bilmiyor, sayfaları güncelleme ekranına götürülür */
  for (const c of await self.clients.matchAll({ type: 'window' })) if (c.url.startsWith(KOK)) { if (eski) c.navigate(KOK + '?guncelle').catch(() => {}); else c.postMessage('yeni-surum'); }
})));
const app = async () => { const r = await (await caches.open(DURUM)).match(KOK + 'surum'); if (!r) return null; const a = 'orbeltel-app-' + await r.text(); return await caches.has(a) ? caches.open(a) : null; };
const dosya = id => new Promise((ok, no) => { const r = indexedDB.open('orbel-tel', 1); r.onupgradeneeded = () => { r.result.createObjectStore('kayit'); r.result.createObjectStore('dosya'); }; r.onerror = () => no(r.error); r.onsuccess = () => { const d = r.result, q = d.transaction('dosya').objectStore('dosya').get(id); q.onsuccess = () => { d.close(); ok(q.result); }; q.onerror = () => { d.close(); no(q.error); }; }; });
async function blob(req, id) {
  const k = await dosya(id).catch(() => null); if (!k) return new Response('', { status: 404 });
  k.blob = new Blob([k.veri], { type: k.tur }); const n = k.blob.size, m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || ''), H = { 'Content-Type': k.tur, 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "sandbox" };
  if (!m || (!m[1] && !m[2])) return new Response(k.blob, { headers: { ...H, 'Content-Length': String(n) } });
  const a = m[1] ? +m[1] : Math.max(0, n - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (a > b) return new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + n } });
  return new Response(k.blob.slice(a, b + 1, k.tur), { status: 206, headers: { ...H, 'Content-Range': `bytes ${a}-${b}/${n}`, 'Content-Length': String(b - a + 1) } });
}
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url), y = u.origin + u.pathname; if (q.method !== 'GET') return;
  if (u.origin === location.origin && u.pathname.startsWith('/_blob/')) return e.respondWith(blob(q, decodeURIComponent(u.pathname.slice(7))));
  if (!y.startsWith(KOK) || /\/(paket2?\.json|isci\.js)$|\/p\/[^/]+$/.test(y)) return;
  if (q.mode === 'navigate') return e.respondWith((async () => {
    const c = await app(), a = c && await c.match(KOK + 'uygulama.html'), kabuk = async () => (await (await caches.open(DURUM)).match(KOK)) || fetch(q);
    if (!a) return kabuk();
    /* kurulu sürüm eskiyse açılışta önce güncelleme ekranı gelir; ?ac her durumda uygulamayı açar */
    return u.search !== '?ac' && self.navigator.onLine && await kurulu() !== SURUM ? kabuk() : a;
  })());
  e.respondWith(app().then(async c => (c && await c.match(y)) || (await (await caches.open(DURUM)).match(y)) || fetch(q)));
});
