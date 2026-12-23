/* Takip Defteri <-> iPhone. Sayfa bu dosyayı yükler ve veriler her değiştiğinde takipKopru.yolla(...) çağırır.
   Uygulamanın dışında (tarayıcıda) hiçbir şey yapmaz. */
(function (k) {
  const kanal = () => k.webkit && k.webkit.messageHandlers && k.webkit.messageHandlers.takip;
  /* Kurulu alarmlar: x = {id, hm, days, ad, on, due, snz} */
  const alarmlar = (L, simdi) => {
    const R = [];
    for (const x of L) {
      if (x.snz > simdi) R.push({ id: x.id + '-ertele', saat: x.hm, ad: x.ad || '', zaman: x.snz });
      if (!x.on) continue;
      if ((x.days || []).length) R.push({ id: x.id, saat: x.hm, gunler: x.days.slice(), ad: x.ad || '' });
      else if (x.due > simdi) R.push({ id: x.id, saat: x.hm, ad: x.ad || '', zaman: x.due });
    }
    return R;
  };
  /* Zamanı gelecek her şey (not, namaz vakti, ilaç, kilo, sayaç): {id, at, title, body} */
  const bildirimler = (L, simdi) => {
    const g = new Set();
    return L.filter(x => x.at > simdi && !g.has(x.id) && g.add(x.id)).sort((a, b) => a.at - b.at)
      .map(x => ({ id: String(x.id), zaman: x.at, baslik: x.title || 'Hatırlatma', metin: x.body || '' }));
  };
  let son = '', t = 0;
  const yolla = (A, B, simdi) => {
    const p = { alarmlar: alarmlar(A || [], simdi || Date.now()), bildirimler: bildirimler(B || [], simdi || Date.now()) };
    const c = kanal(); if (!c) return Promise.resolve(null);
    const j = JSON.stringify(p); if (j === son) return Promise.resolve(null);
    son = j; clearTimeout(t);
    return new Promise((ok, no) => { t = setTimeout(() => c.postMessage(p).then(ok, e => { son = ''; no(e); }), 400); });
  };
  k.takipKopru = { yolla, alarmlar, bildirimler, var: () => !!kanal() };
  if (typeof module !== 'undefined') module.exports = k.takipKopru;
})(typeof window !== 'undefined' ? window : globalThis);
