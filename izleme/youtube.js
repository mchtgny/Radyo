// YouTube Data API v3, yalnızca okuma.
import { jeton, gecersizSay } from './google.js?v=3';

export class YTHata extends Error { constructor(kod, ayrinti = '') { super(kod); this.kod = kod; this.ayrinti = ayrinti; } }

export async function iste(yol, p) {
  const t = jeton();
  if (!t) throw new YTHata('oturum_bitti');
  let r;
  try {
    r = await fetch(`https://www.googleapis.com/youtube/v3/${yol}?${new URLSearchParams(p)}`, { headers: { Authorization: `Bearer ${t}` } });
  } catch { throw new YTHata('ag'); }
  if (r.ok) return r.json();
  const e = (await r.json().catch(() => ({}))).error || {};
  const neden = [e.errors?.[0]?.reason, ...(e.details || []).map(d => d.reason)].filter(Boolean).join(' ');
  if (r.status === 401) { gecersizSay(); throw new YTHata('oturum_bitti'); }
  if (/accessNotConfigured|SERVICE_DISABLED/.test(neden)) throw new YTHata('api_kapali', e.message);
  if (/quota|rateLimit/i.test(neden)) throw new YTHata('kota', e.message);
  if (/insufficientPermissions|SCOPE_INSUFFICIENT/i.test(neden)) throw new YTHata('izin_eksik', e.message);
  if (r.status === 404) throw new YTHata('bulunamadi', e.message);
  throw new YTHata('api', `${r.status} ${neden} ${e.message || ''}`.trim());
}

const kapak = t => (t?.medium || t?.high || t?.default)?.url || '';
export function sureOku(iso) {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(iso || '');
  return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : 0;
}
const video = v => ({
  id: v.id, ad: v.snippet.title, kanal: v.snippet.channelTitle, kapak: kapak(v.snippet.thumbnails),
  sure: sureOku(v.contentDetails?.duration), canli: v.snippet.liveBroadcastContent === 'live', an: v.snippet.publishedAt || '',
});

export async function kanalim() {
  const k = (await iste('channels', { part: 'snippet', mine: 'true' })).items?.[0];
  return k ? { ad: k.snippet.title, resim: kapak(k.snippet.thumbnails) } : null;
}
const listeYap = l => ({ id: l.id, ad: l.snippet.title, kanal: l.snippet.channelTitle, kapak: kapak(l.snippet.thumbnails), adet: l.contentDetails.itemCount });
export async function listelerim() {
  const son = []; let s;
  do {
    const r = await iste('playlists', { part: 'snippet,contentDetails', mine: 'true', maxResults: 50, ...(s && { pageToken: s }) });
    son.push(...(r.items || []).map(listeYap)); s = r.nextPageToken;
  } while (s);
  return son;
}
export async function listeBilgi(id) {
  const l = (await iste('playlists', { part: 'snippet,contentDetails', id })).items?.[0];
  if (!l) throw new YTHata('bulunamadi');
  return listeYap(l);
}
export async function videolar(idler) {
  if (!idler.length) return [];
  const r = await iste('videos', { part: 'snippet,contentDetails', id: idler.join(','), maxResults: 50 });
  return (r.items || []).map(video);
}
// Silinmiş/özel videolar YouTube'dan bilgisiz gelir; atlanır ve sayısı bildirilir.
export async function listeSayfa(id, sayfa) {
  const r = await iste('playlistItems', { part: 'contentDetails', playlistId: id, maxResults: 50, ...(sayfa && { pageToken: sayfa }) });
  const idler = (r.items || []).map(x => x.contentDetails.videoId);
  const bul = new Map((await videolar([...new Set(idler)])).map(v => [v.id, v]));
  return { videolar: idler.map(i => bul.get(i)).filter(Boolean), atlanan: idler.filter(i => !bul.has(i)).length, sonraki: r.nextPageToken };
}
export async function begenilen(sayfa) {
  const r = await iste('videos', { part: 'snippet,contentDetails', myRating: 'like', maxResults: 50, ...(sayfa && { pageToken: sayfa }) });
  return { videolar: (r.items || []).map(video), atlanan: 0, sonraki: r.nextPageToken };
}

// Arama: günlük ayrı ve düşük bir sınırı var, bu yüzden yalnızca kullanıcı isteyince çağrılır.
export async function ara(q, sayfa) {
  const r = await iste('search', { part: 'id', type: 'video', videoEmbeddable: 'true', regionCode: 'TR', maxResults: 24, q, ...(sayfa && { pageToken: sayfa }) });
  const idler = (r.items || []).map(x => x.id?.videoId).filter(Boolean), bul = new Map((await videolar(idler)).map(v => [v.id, v]));
  return { videolar: idler.map(i => bul.get(i)).filter(Boolean), atlanan: 0, sonraki: r.nextPageToken };
}
export async function populer(sayfa) {
  const r = await iste('videos', { part: 'snippet,contentDetails', chart: 'mostPopular', regionCode: 'TR', maxResults: 24, ...(sayfa && { pageToken: sayfa }) });
  return { videolar: (r.items || []).map(video), atlanan: 0, sonraki: r.nextPageToken };
}
// Abone olunan kanalların son videoları: her kanalın "yüklenenler" listesi UC… yerine UU… ile başlar.
export async function abonelik(sayfa) {
  const r = await iste('subscriptions', { part: 'snippet', mine: 'true', order: 'relevance', maxResults: 15, ...(sayfa && { pageToken: sayfa }) });
  const kanal = (r.items || []).map(x => x.snippet.resourceId?.channelId).filter(k => /^UC/.test(k || ''));
  const son = await Promise.allSettled(kanal.map(k => iste('playlistItems', { part: 'contentDetails', playlistId: 'UU' + k.slice(2), maxResults: 4 })));
  const hata = son.find(x => x.status === 'rejected' && ['oturum_bitti', 'kota', 'ag'].includes(x.reason.kod));
  if (hata) throw hata.reason;
  const idler = [...new Set(son.flatMap(x => x.status === 'fulfilled' ? (x.value.items || []).map(i => i.contentDetails.videoId) : []))];
  const v = []; for (let i = 0; i < idler.length; i += 50) v.push(...await videolar(idler.slice(i, i + 50)));
  return { videolar: v.sort((a, b) => a.an < b.an ? 1 : -1), atlanan: 0, sonraki: r.nextPageToken };
}

export function baglantiCoz(metin) {
  let u; metin = metin.trim();
  if (/^[\w-]{11}$/.test(metin)) return { video: metin };
  try { u = new URL(/^https?:\/\//i.test(metin) ? metin : 'https://' + metin); } catch { return null; }
  const ev = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  const gecerli = v => (/^[\w-]{11}$/.test(v || '') ? v : null);
  let v = null;
  if (ev === 'youtu.be') v = gecerli(u.pathname.split('/')[1]);
  else if (ev === 'youtube.com' || ev === 'youtube-nocookie.com')
    v = gecerli(u.searchParams.get('v')) || gecerli(/^\/(?:shorts|live|embed|v)\/([^/]+)/.exec(u.pathname)?.[1]);
  else return null;
  const l = u.searchParams.get('list');
  if (v) return { video: v };
  return l && /^[\w-]+$/.test(l) ? { liste: l } : null;
}
