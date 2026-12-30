/* Uygulama dosyaları sunucuda şifreli durur (AES-256-GCM). Anahtar yalnızca kullanıcının yedek dosyasındadır;
   bir kez okunur, cihazda saklanır ki yeni yedeklere de yazılabilsin.
   İlk parça küçüktür ve bütün dosyaların listesini taşır; telefonda aynısı duran dosyalar yeniden inmez. */
window.OrbelKilit = (() => {
  const KOK = new URL('./', location.href.split(/[?#]/)[0]).href, DURUM = 'orbeltel-durum', ON = 'orbeltel-app-';
  const kasa = (f, yaz) => new Promise((ok, no) => { const r = indexedDB.open('orbeltel-kasa', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onerror = () => no(r.error); r.onsuccess = () => { const d = r.result, t = d.transaction('k', yaz ? 'readwrite' : 'readonly'), q = f(t.objectStore('k')); t.oncomplete = () => { d.close(); ok(q.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }; });
  const anahtar = () => kasa(s => s.get('anahtar')), sakla = a => kasa(s => s.put(a, 'anahtar'), true);
  const kurulu = async () => { const r = await (await caches.open(DURUM)).match(KOK + 'surum'); const s = r && await r.text(); return s && await caches.has(ON + s) && await (await caches.open(ON + s)).match(KOK + 'uygulama.html') ? s : null; };
  const ozet = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 20);
  async function kur(a, ilerle = () => {}) {
    let ham; try { ham = Uint8Array.from(atob(a), c => c.charCodeAt(0)); } catch { throw Error('anahtar'); }
    if (ham.length !== 32) throw Error('anahtar');
    const k = await crypto.subtle.importKey('raw', ham, 'AES-GCM', false, ['decrypt']);
    const y = await fetch(KOK + 'paket2.json?t=' + Date.now(), { cache: 'no-store' }); if (!y.ok) throw Error('ag');
    const p = await y.json(), eskiS = await kurulu(); if (eskiS === p.surum) return false;
    const c = await caches.open(ON + p.surum), eski = eskiS && await caches.open(ON + eskiS);
    const koy = (ad, tur, b) => c.put(KOK + ad, new Response(b, { headers: { 'Content-Type': /^text|json$|javascript/.test(tur) ? tur + ';charset=utf-8' : tur, 'Content-Length': String(b.byteLength) } }));
    const parca = async ad => {
      const r = await fetch(KOK + 'p/' + ad + '.bin'); if (!r.ok) throw Error('ag');
      const b = await r.arrayBuffer(); let d;
      try { d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: new TextEncoder().encode(ad) }, k, b.slice(12)); } catch { throw Error('anahtar'); }
      const n = new DataView(d).getUint32(0), L = JSON.parse(new TextDecoder().decode(new Uint8Array(d, 4, n))); let o = 4 + n, harita = null;
      for (const [f, tur, boy] of L) { const v = d.slice(o, o + boy); o += boy; if (f === 'harita.json') harita = JSON.parse(new TextDecoder().decode(v)); else await koy(f, tur, v); }
      return harita;
    };
    try {
      const H = await parca(p.parca[0]); ilerle(1 / p.parca.length);
      for (let i = 1; i < p.parca.length; i++) {
        const L = H[p.parca[i]]; let var_ = 1;
        for (const [f, tur, oz] of L) { let b = null; for (const q of [c, eski]) { const r = q && await q.match(KOK + f); if (r) { const x = await r.arrayBuffer(); if (await ozet(x) === oz) { b = x; break; } } } if (!b) { var_ = 0; break; } await koy(f, tur, b); }
        if (!var_) await parca(p.parca[i]);
        ilerle((i + 1) / p.parca.length);
      }
    } catch (e) { if (e.message === 'anahtar') await caches.delete(ON + p.surum); throw e; }
    await (await caches.open(DURUM)).put(KOK + 'surum', new Response(p.surum));
    for (const x of await caches.keys()) if (x.startsWith(ON) && x !== ON + p.surum) await caches.delete(x);
    return true;
  }
  /* güncelleme bitince bir sonraki açılış kısa bir haber gösterir */
  const haberle = () => { try { localStorage.setItem('orbel-guncellendi', '1'); } catch {} };
  /* Uygulama açıkken yeni sürüm çıkarsa arkada sessizce iner, hiçbir şey sorulmaz. Son dokunuştan
     4 saniye sonra yeni hale geçilir, açık sayfada kalınır; yazı yazılırken, pencere açıkken, ses çalarken beklenir. Not ve Hatim
     sayfasında okuma bölünmesin diye sayfadan çıkılması ya da uygulamaya geri dönülmesi beklenir. */
  if (window.ORBEL_KABUK !== true && 'serviceWorker' in navigator) {
    let son = 0, iniyor = false, hazir = false, dokundu = false, dokunus = 0, gizli = 0, nobet = 0; const calan = new Set, kaynak = new Set;
    const oynat = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { calan.add(this); return oynat.apply(this, arguments); };
    if (window.AudioScheduledSourceNode) for (const S of [window.OscillatorNode, window.AudioBufferSourceNode, window.ConstantSourceNode]) if (S && S.prototype.start) { const b = S.prototype.start; S.prototype.start = function () { kaynak.add(this); this.addEventListener('ended', () => kaynak.delete(this)); return b.apply(this, arguments); }; }
    const sayfa = () => location.hash.slice(1);
    const mesgul = () => { for (const a of calan) if (a.paused || a.ended) calan.delete(a); const f = document.activeElement;
      return calan.size > 0 || kaynak.size > 0 || !!(f && f.matches('input,textarea,select,[contenteditable="true"]')) || !!document.querySelector('.tk-ov,.pop-ov,.sy-ek'); };
    const gec = () => { if (!hazir || document.hidden || mesgul() || dokundu && (Date.now() - dokunus < 4000 || /^(not|hatim)$/.test(sayfa()))) return; hazir = false; clearInterval(nobet); try { sessionStorage.setItem('orbel-sayfa', sayfa()); } catch {} location.reload(); };
    const haber = () => { let v = null; try { v = localStorage.getItem('orbel-guncellendi'); localStorage.removeItem('orbel-guncellendi'); } catch {} if (!v || document.getElementById('orHaber')) return;
      const n = (/Orbel sürüm ([\d.]+)/.exec(document.documentElement.innerHTML) || [])[1], b = document.createElement('div'); b.id = 'orHaber'; b.setAttribute('role', 'status'); b.textContent = 'Orbel güncellendi' + (n ? ', sürüm ' + n : '');
      b.style.cssText = 'position:fixed;z-index:99999;left:50%;top:calc(env(safe-area-inset-top,0px) + 10px);transform:translateX(-50%);padding:14px 20px;border-radius:23px;background:#54479A;color:#fff;font:650 16px/1.2 -apple-system,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35);white-space:nowrap;transition:opacity .3s';
      b.onclick = () => b.remove(); document.body.append(b); setTimeout(() => { b.style.opacity = '0'; setTimeout(() => b.remove(), 350); }, 4500); };
    const indir = async () => { if (iniyor || hazir) return; iniyor = true; try { const a = await anahtar(); if (a && await kur(a)) { hazir = true; haberle(); clearInterval(nobet); nobet = setInterval(gec, 1000); } } catch {} iniyor = false; gec(); };
    const bak = () => { if (document.hidden || Date.now() - son < 6e4 || !navigator.onLine) return; son = Date.now(); navigator.serviceWorker.ready.then(r => r.update()).catch(() => {}).then(indir); };
    ['pointerdown', 'touchstart', 'keydown'].forEach(t => addEventListener(t, () => { dokundu = true; dokunus = Date.now(); }, { capture: true, passive: true }));
    addEventListener('load', () => { setTimeout(bak, 1500); setTimeout(haber, 700);
      let y = ''; try { y = sessionStorage.getItem('orbel-sayfa') || ''; sessionStorage.removeItem('orbel-sayfa'); } catch {}
      if (/^[a-z]+$/.test(y) && y !== 'gun') setTimeout(() => { const b = !dokundu && document.querySelector('[data-tab="' + y + '"]'); if (b) b.click(); }, 250); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { gizli = Date.now(); return; }
      if (Date.now() - gizli > (/^(not|hatim)$/.test(sayfa()) ? 6e5 : 3e4)) { dokundu = false; gec(); } bak(); });
    navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'yeni-surum') indir(); });
  }
  return { anahtar, sakla, kur, kurulu, haberle };
})();
