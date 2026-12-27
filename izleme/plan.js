// Hatırlatma mantığı: tarayıcıdan bağımsız, saf işlevler. Gün numarası: 0 Pazar … 6 Cumartesi.
// hat: { tur:'bir'|'gun'|'hafta'|'gunler', tarih:'YYYY-MM-DD', saat:'HH:MM', gunler:[..] }
const saatKoy = (g, saat) => { const [s, d] = saat.split(':').map(Number); const x = new Date(g); x.setHours(s, d, 0, 0); return x; };
const birTarih = h => { const [y, a, g] = h.tarih.split('-').map(Number); return saatKoy(new Date(y, a - 1, g), h.saat); };
const uyar = (h, g) => h.tur === 'gun' || h.gunler.includes(g.getDay());

export function sonrakiAn(h, t) {
  if (h.tur === 'bir') { const x = +birTarih(h); return x > t ? x : null; }
  for (let i = 0; i < 9; i++) { const g = new Date(t); g.setDate(g.getDate() + i); const x = saatKoy(g, h.saat); if (+x > t && uyar(h, x)) return +x; }
  return null;
}
export function oncekiAn(h, t) {
  if (h.tur === 'bir') { const x = +birTarih(h); return x <= t ? x : null; }
  for (let i = 0; i < 9; i++) { const g = new Date(t); g.setDate(g.getDate() - i); const x = saatKoy(g, h.saat); if (+x <= t && uyar(h, x)) return +x; }
  return null;
}
export const siradaki = p => p.videolar.find(v => !v.izlendi) || null;
export const bitti = p => p.videolar.every(v => v.izlendi);

// Plan için durum: şu an çalması gereken hatırlatma var mı, yoksa sıradaki ne zaman?
export function durum(p, t) {
  if (bitti(p)) return { bitti: true, vakti: false, sonraki: null };
  if (p.ertele) return p.ertele <= t ? { vakti: true, an: p.ertele, sonraki: sonrakiAn(p.hat, t) } : { vakti: false, ertelendi: true, sonraki: p.ertele };
  const o = oncekiAn(p.hat, t);
  if (o && o > Math.max(p.kuruldu, p.goruldu || 0)) return { vakti: true, an: o, sonraki: sonrakiAn(p.hat, t) };
  return { vakti: false, sonraki: sonrakiAn(p.hat, t) };
}
export function isaretle(p, id, izlendi, t) {
  const v = p.videolar.find(x => x.id === id);
  if (!v) return;
  const oyduMu = siradaki(p)?.id === id;
  v.izlendi = izlendi ? t : null;
  if (izlendi && (oyduMu || bitti(p))) { p.goruldu = t; p.ertele = null; }
}
export function ertele(p, an, t) { p.ertele = an; p.goruldu = t; }

const IG = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const kac = s => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const iki = n => String(n).padStart(2, '0');
const yerel = d => `${d.getFullYear()}${iki(d.getMonth() + 1)}${iki(d.getDate())}T${iki(d.getHours())}${iki(d.getMinutes())}00`;
// RFC 5545: satır en çok 75 bayt; çok baytlı harf ortadan bölünmez.
function katla(s) {
  const kod = new TextEncoder(); let son = '', n = 0;
  for (const c of s) { const b = kod.encode(c).length; if (n + b > 74) { son += '\r\n '; n = 1; } son += c; n += b; }
  return son;
}
// tekAn verilirse yalnızca o ana bir kerelik hatırlatma üretir (erteleme).
export function takvim(p, adres, t, tekAn) {
  const bas = tekAn || sonrakiAn(p.hat, t);
  if (!bas) return null;
  const h = p.hat, link = `${adres}#plan=${p.id}`;
  const kural = tekAn || h.tur === 'bir' ? null : h.tur === 'gun' ? 'FREQ=DAILY' : `FREQ=WEEKLY;BYDAY=${h.gunler.map(g => IG[g]).join(',')}`;
  const ad = p.videolar.length === 1 ? p.videolar[0].ad : p.ad;
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Orbel//Izleme//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${p.id}${tekAn ? '-' + tekAn : ''}@orbel-izleme`, `DTSTAMP:${new Date(t).toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${yerel(new Date(bas))}`, 'DURATION:PT15M', kural && `RRULE:${kural}`,
    `SUMMARY:${kac('İzle: ' + ad)}`, `DESCRIPTION:${kac('Sıradaki videoyu aç: ' + link)}`, `URL:${link}`, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${kac('İzle: ' + ad)}`, 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', '',
  ].filter(x => x !== null && x !== false).map(katla).join('\r\n');
}
