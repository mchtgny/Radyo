/* Uygulama dosyaları sunucuda şifreli durur (AES-256-GCM). Anahtar yalnızca kullanıcının yedek dosyasındadır;
   bir kez okunur, cihazda dışa aktarılabilir biçimde saklanır ki yeni yedeklere de yazılabilsin. */
window.OrbelKilit = (() => {
  const KOK = new URL('./', location.href.split(/[?#]/)[0]).href, DURUM = 'orbeltel-durum';
  const kasa = (f, yaz) => new Promise((ok, no) => { const r = indexedDB.open('orbeltel-kasa', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onerror = () => no(r.error); r.onsuccess = () => { const d = r.result, t = d.transaction('k', yaz ? 'readwrite' : 'readonly'), q = f(t.objectStore('k')); t.oncomplete = () => { d.close(); ok(q.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }; });
  const anahtar = () => kasa(s => s.get('anahtar')), sakla = a => kasa(s => s.put(a, 'anahtar'), true);
  const kurulu = async () => { const r = await (await caches.open(DURUM)).match(KOK + 'surum'); const s = r && await r.text(); return s && await caches.has('orbeltel-app-' + s) && await (await caches.open('orbeltel-app-' + s)).match(KOK + 'uygulama.html') ? s : null; };
  async function kur(a, ilerle = () => {}) {
    let ham; try { ham = Uint8Array.from(atob(a), c => c.charCodeAt(0)); } catch { throw Error('anahtar'); }
    if (ham.length !== 32) throw Error('anahtar');
    const k = await crypto.subtle.importKey('raw', ham, 'AES-GCM', false, ['decrypt']);
    const y = await fetch(KOK + 'paket.json', { cache: 'no-store' }); if (!y.ok) throw Error('ag');
    const p = await y.json(); if (await kurulu() === p.surum) return false;
    const c = await caches.open('orbeltel-app-' + p.surum);
    for (let i = 0; i < p.parca.length; i++) {
      const r = await fetch(KOK + 'p/' + p.parca[i]); if (!r.ok) throw Error('ag');
      const b = await r.arrayBuffer(); let d;
      try { d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: new TextEncoder().encode(`${p.surum}:${i}`) }, k, b.slice(12)); } catch { await caches.delete('orbeltel-app-' + p.surum); throw Error('anahtar'); }
      const n = new DataView(d).getUint32(0), L = JSON.parse(new TextDecoder().decode(new Uint8Array(d, 4, n))); let o = 4 + n;
      for (const [ad, tur, boy] of L) { await c.put(KOK + ad, new Response(d.slice(o, o + boy), { headers: { 'Content-Type': /^text|json$|javascript/.test(tur) ? tur + ';charset=utf-8' : tur, 'Content-Length': String(boy) } })); o += boy; }
      ilerle((i + 1) / p.parca.length);
    }
    const eski = await kurulu();
    await (await caches.open(DURUM)).put(KOK + 'surum', new Response(p.surum));
    for (const x of await caches.keys()) if (/^orbeltel-app-/.test(x) && x !== 'orbeltel-app-' + p.surum && x !== 'orbeltel-app-' + eski) await caches.delete(x);
    return true;
  }
  /* uygulama açıkken: yeni sürüm sessizce iner, bir sonraki açılışta gelir */
  if (window.ORBEL_KABUK !== true) setTimeout(async () => { try { const a = await anahtar(); if (a && navigator.onLine) await kur(a); } catch {} }, 15000);
  return { anahtar, sakla, kur, kurulu };
})();
