// Google bağlantısı. İki yol var:
//  - pencere: Google Identity Services token istemcisi (bilgisayar)
//  - yönlendirme: aynı sekmede Google'a gidip dönme (iPad/iPhone varsayılanı, pencere engeli olmaz)
import { CLIENT_ID, IZIN, REDIRECT_URI } from './ayar.js?v=3';

const ANAHTAR = 'izleme.google', BEKLEYEN = 'izleme.bekleyen';
const depo = {
  al(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } },
  koy(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  sil(k) { try { sessionStorage.removeItem(k); } catch {} },
};
let oturum = depo.al(ANAHTAR);

export const mobilMi = () =>
  /iPad|iPhone|iPod|Android/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const bagliMi = () => !!oturum && oturum.bitis > Date.now() + 5000;
export const suresiDoldu = () => !!oturum && !bagliMi();
export const jeton = () => (bagliMi() ? oturum.jeton : null);
export const bitis = () => oturum?.bitis ?? null;
export function unut() { oturum = null; depo.sil(ANAHTAR); }
export function gecersizSay() { if (oturum) { oturum.bitis = 0; depo.koy(ANAHTAR, oturum); } }

function kaydet(y) {
  // Kullanıcı izin ekranında YouTube kutusunu işaretlemeden devam edebilir.
  if (!String(y.scope || '').split(' ').includes(IZIN)) return { hata: 'izin_eksik' };
  oturum = { jeton: y.access_token, bitis: Date.now() + (Number(y.expires_in) || 3600) * 1000 };
  depo.koy(ANAHTAR, oturum);
  return { tamam: true };
}

export function yonlendir() {
  const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  if (!depo.koy(BEKLEYEN, { state, an: Date.now() })) return { hata: 'depolama_kapali' };
  const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  u.search = new URLSearchParams({
    client_id: CLIENT_ID, redirect_uri: REDIRECT_URI, response_type: 'token',
    scope: IZIN, state, include_granted_scopes: 'true', hl: 'tr',
  });
  location.assign(u);
  return { yonleniyor: true };
}

// Sayfa açılışında ve geri tuşuyla dönüşte çağrılır. Google'dan dönüş yoksa null.
export function donusuIsle() {
  const h = new URLSearchParams(location.hash.slice(1));
  const bekleyen = depo.al(BEKLEYEN);
  if (!h.has('access_token') && !(h.has('error') && h.has('state')) && !(h.has('error') && bekleyen)) {
    if (!bekleyen) return null;
    depo.sil(BEKLEYEN);
    return Date.now() - bekleyen.an < 30 * 60e3 ? { hata: 'yanitsiz_donus' } : null;
  }
  history.replaceState(null, '', location.pathname); // jeton adres çubuğunda ve geçmişte kalmasın
  depo.sil(BEKLEYEN);
  if (!bekleyen || bekleyen.state !== h.get('state')) return { hata: 'state_uyusmuyor' };
  if (h.has('error')) return { hata: h.get('error') };
  return kaydet(Object.fromEntries(h));
}

let gis;
export function gisYukle() {
  return gis ??= new Promise((tamam, hata) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => (window.google?.accounts?.oauth2 ? tamam(window.google.accounts.oauth2) : hata(Error('gis')));
    s.onerror = () => { gis = null; s.remove(); hata(Error('gis')); };
    document.head.append(s);
  });
}

export function pencereyleBaglan() {
  const o = window.google?.accounts?.oauth2;
  if (!o) { gisYukle().catch(() => {}); return Promise.resolve({ hata: 'gis_yuklenmedi' }); }
  return new Promise(son => {
    o.initTokenClient({
      client_id: CLIENT_ID, scope: IZIN,
      callback: y => son(y.error ? { hata: y.error } : kaydet(y)),
      error_callback: e => son({ hata: e?.type || 'unknown' }),
    }).requestAccessToken();
  });
}

// Google'daki izni de kaldırır. Kaldırıldığı doğrulanamazsa dogrulandi:false döner.
export async function baglantiyiKes() {
  const t = oturum?.jeton; let dogrulandi = false;
  if (t) {
    try {
      const o = await Promise.race([gisYukle(), new Promise((_, r) => setTimeout(r, 6000))]);
      dogrulandi = await new Promise(r => { o.revoke(t, y => r(!!y?.successful)); setTimeout(() => r(false), 6000); });
    } catch {}
  }
  unut();
  return { dogrulandi };
}
