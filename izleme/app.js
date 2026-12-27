import { CLIENT_ID, ORIGIN, REDIRECT_URI, API_AC, ISTEMCI_AYAR } from './ayar.js?v=4';
import * as G from './google.js?v=4';
import * as Y from './youtube.js?v=4';
import * as P from './plan.js?v=4';

const $ = s => document.querySelector(s);
const kac = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const simge = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const TIK = simge('<path d="m5 12.5 4.5 4.5L19 7.5" stroke-width="2.6"/>');
const GUN = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'], GUNSIRA = [1, 2, 3, 4, 5, 6, 0];

/* ---------- kayıt ---------- */
const KAYIT = 'orbel.izleme.v1';
let kayitHatasi = false;
function oku() { try { const x = JSON.parse(localStorage.getItem(KAYIT)); return Array.isArray(x?.planlar) ? x.planlar : []; } catch { return []; } }
let planlar = oku();
function yaz() {
  try { localStorage.setItem(KAYIT, JSON.stringify({ planlar })); kayitHatasi = false; }
  catch { kayitHatasi = true; bildir('Kaydedilemedi: tarayıcı bu sitede veri saklamaya izin vermiyor.'); }
}
addEventListener('storage', e => { if (e.key === KAYIT) { planlar = oku(); ciz(); } });

/* ---------- durum ---------- */
const D = {
  sayfa: 'sira', hata: null, mesgul: false, acikPlan: null, detay: false,
  kanal: undefined, listeler: null, listeHata: null, acik: null, icerik: null, elle: [], secili: new Map(),
};

/* ---------- metin ---------- */
const sureYaz = s => { if (!s) return ''; const a = Math.floor(s / 3600), d = Math.floor(s % 3600 / 60), n = String(s % 60).padStart(2, '0'); return a ? `${a}:${String(d).padStart(2, '0')}:${n}` : `${d}:${n}`; };
const saatYaz = t => new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');
function anYaz(t) {
  if (!t) return '';
  const g = new Date(t), b = new Date(); const f = Math.round((new Date(g).setHours(0, 0, 0, 0) - b.setHours(0, 0, 0, 0)) / 864e5);
  const ad = f === 0 ? 'Bugün' : f === 1 ? 'Yarın' : f === -1 ? 'Dün' : g.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
  return `${ad} ${saatYaz(t)}`;
}
function hatYaz(h) {
  const s = h.saat.replace(':', '.');
  if (h.tur === 'bir') return `Bir kez, ${s}`;
  if (h.tur === 'gun') return `Her gün ${s}`;
  return `${GUNSIRA.filter(g => h.gunler.includes(g)).map(g => GUN[g]).join(', ')} ${s}`;
}
const HATA = {
  popup_failed_to_open: ['Tarayıcı Google penceresini engelledi', 'Aynı sekmede bağlan; bu yol pencere açmaz.', 'yon'],
  popup_closed: ['Google penceresi tamamlanmadan kapandı', 'Sen kapattıysan yeniden dene. Pencerede origin_mismatch yazdıysa aşağıdaki origin değeri Google Cloud’da eksik.', 'yon', 'deger'],
  gis_yuklenmedi: ['Google bağlantı dosyası yüklenemedi', 'Reklam engelleyici ya da ağ engelliyor olabilir. Aynı sekmede bağlanmayı dene.', 'yon'],
  access_denied: ['İzin verilmedi', 'İzin ekranında vazgeçtin ya da bu hesap test kullanıcıları listesinde değil.', 'yon'],
  izin_eksik: ['YouTube izni işaretlenmedi', 'Google’ın izin ekranında “YouTube hesabınızı görüntüleme” kutusunu işaretleyip devam et.', 'yon'],
  yanitsiz_donus: ['Google’dan yanıt gelmeden dönüldü', 'Kendin geri döndüysen yeniden dene. Ekranda redirect_uri_mismatch yazdıysa aşağıdaki yönlendirme adresi Google Cloud’da eksik ya da farklı yazılmış.', 'yon', 'deger'],
  state_uyusmuyor: ['Güvenlik kontrolü tutmadı', 'Yanıt bu sekmede başlatılan girişe ait değil, bu yüzden kullanılmadı. Yeniden bağlan.', 'yon'],
  depolama_kapali: ['Tarayıcı oturum bilgisini saklayamıyor', 'Safari’de çerezleri engelleme açıksa bu site için kapat.', null],
  oturum_bitti: ['Google oturumunun süresi doldu', 'Google bu izni yaklaşık bir saatliğine verir. Hatırlatmaların duruyor; bir dokunuşla yeniden bağlan.', 'yon'],
  api_kapali: ['YouTube Data API v3 kapalı', 'Google girişi çalıştı. Projende API’yi etkinleştir, birkaç dakika bekleyip yeniden dene.', 'api'],
  kota: ['YouTube’un günlük sorgu sınırı doldu', 'Sınır Pasifik saatine göre gece yarısı sıfırlanır.', 'yeni'],
  ag: ['YouTube’a ulaşılamadı', 'İnternet bağlantını kontrol edip yeniden dene.', 'yeni'],
  arama_kota: ['Bugünkü arama sınırı doldu', 'YouTube günde sınırlı sayıda aramaya izin veriyor. Popüler, abonelikler ve listelerin çalışmaya devam eder.', null],
  bulunamadi: ['Bulunamadı', 'Liste ya da video silinmiş veya özel olabilir.', null],
};
const hataBilgi = k => HATA[k] || ['Beklenmeyen bir hata oldu', String(k), 'yon'];
function hataKutu(k, ayrinti) {
  const [b, a, is, deger] = hataBilgi(k);
  return `<div class="not" role="alert"><div><h3>${kac(b)}</h3><p>${kac(a)}</p>${ayrinti ? `<p class="s">${kac(ayrinti)}</p>` : ''}</div>
  ${is === 'yon' ? '<button class="d ana" data-is="yonlendir">Yeniden bağlan</button>' : ''}
  ${is === 'api' ? `<a class="d ana" href="${API_AC}" target="_blank" rel="noopener">API’yi etkinleştir</a>` : ''}
  ${is === 'yeni' || is === 'api' ? '<button class="d" data-is="tazele">Yeniden dene</button>' : ''}
  ${deger && D.sayfa !== 'hesap' ? '<button class="d" data-sayfa="hesap">Değerleri göster</button>' : ''}</div>`;
}
let bt;
function bildir(m) { $('#bildirim').textContent = m; clearTimeout(bt); bt = setTimeout(() => $('#bildirim').textContent = '', 4500); }

/* ---------- parçalar ---------- */
const MANZARA = `<svg viewBox="0 0 1000 372" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="gk" x2="0" y2="1"><stop stop-color="#262A63"/><stop offset=".5" stop-color="#6B5590"/><stop offset=".8" stop-color="#D98F86"/><stop offset="1" stop-color="#F3BFA6"/></linearGradient></defs>
<path fill="url(#gk)" d="M0 0h1000v372H0z"/><g fill="#FFF3E2"><circle cx="90" cy="52" r="1.8"/><circle cx="218" cy="92" r="1.4"/><circle cx="352" cy="40" r="2"/><circle cx="470" cy="78" r="1.3"/><circle cx="905" cy="34" r="1.8"/><circle cx="962" cy="96" r="1.4"/><circle cx="560" cy="28" r="1.5"/></g>
<path fill="#54457F" d="M0 262c120-52 210-40 330-8s230 20 350-22 220-30 320 6v134H0z"/><path fill="#343468" d="M0 306c160-44 300-14 460-2s330-42 540-18v86H0z"/><path fill="#23265C" d="M0 340c220-26 420 4 620-6s280-14 380-2v40H0z"/></svg>`;
const resim = (u, a = '') => /^https:\/\//.test(u || '') ? `<img src="${kac(u)}" alt="${kac(a)}" loading="lazy" referrerpolicy="no-referrer">` : '';
const izleLink = v => `<button class="d ana" data-is="oynat" data-v="${kac(v.id)}">İzle</button>`;
const OYNAT = simge('<path d="M8.500 6.200v11.600l9.200-5.800z" fill="currentColor"/>');
const kapakD = v => `<button class="kpk" data-is="oynat" data-v="${kac(v.id)}" aria-label="Oynat: ${kac(v.ad)}">${resim(v.kapak)}${v.sure ? `<i>${sureYaz(v.sure)}</i>` : v.canli ? '<i>Canlı</i>' : ''}</button>`;
const baglanDugme = () => `<button class="d ana" data-is="baglan" ${D.mesgul ? 'disabled' : ''}>${D.mesgul ? 'Google bekleniyor…' : G.suresiDoldu() ? 'Google’a yeniden bağlan' : 'Google ile bağlan'}</button>`;

function siraliPlanlar(t = Date.now()) {
  return planlar.map(p => ({ p, d: P.durum(p, t) })).sort((a, b) => a.d.bitti - b.d.bitti || b.d.vakti - a.d.vakti || (a.d.sonraki || 9e15) - (b.d.sonraki || 9e15));
}

/* ---------- Sıradaki ---------- */
function siraEkrani() {
  const s = siraliPlanlar(), acik = s.find(x => x.p.id === D.acikPlan) || s[0];
  const one = D.acikPlan && acik ? acik : s.find(x => !x.d.bitti);
  const v = one && P.siradaki(one.p);
  const tepe = v ? `<section class="tepe">${MANZARA}<div class="y"><p>${one.d.vakti ? 'Şimdi izleme vakti' : one.d.ertelendi ? `Ertelendi: ${anYaz(one.d.sonraki)}` : one.d.sonraki ? anYaz(one.d.sonraki) : 'Sırada'}</p><h1>${kac(v.ad)}</h1><p class="tek">${kac(v.kanal)}${v.sure ? ` · ${sureYaz(v.sure)}` : ''}</p>
    <div class="dizi">${izleLink(v)}<button class="d" data-is="izledim" data-p="${one.p.id}" data-v="${kac(v.id)}">İzledim</button><button class="d" data-is="ertele" data-p="${one.p.id}">Ertele</button></div></div><button class="perde" data-is="oynat" data-v="${kac(v.id)}" aria-label="Videoyu oynat">${resim(v.kapak)}<span>${OYNAT}</span></button></section>`
    : `<section class="tepe">${MANZARA}<div class="y"><h1>${planlar.length ? 'Hepsini izledin' : 'Ne izlemek istersin?'}</h1><p>${planlar.length ? 'Yeni bir liste seçebilirsin.' : 'Video ya da liste seç, saatini belirle.'}</p><div class="dizi">${G.bagliMi() ? '<button class="d ana" data-sayfa="kesfet">Video seç</button>' : baglanDugme()}</div></div><div class="perde"></div></section>`;
  if (!s.length) return tepe + (D.hata ? hataKutu(D.hata) : '') + '<div class="kart" style="flex:1;display:flex"><div class="bos"><h2>Henüz hatırlatma yok</h2><p class="s">Örneğin 30 videoluk bir İngilizce listesi seç, her akşam 20.00’de sıradaki video hatırlatılsın.</p></div></div>';
  const p = acik.p, n = p.videolar.filter(x => x.izlendi).length;
  return tepe + (D.hata ? hataKutu(D.hata) : '') + `<div class="iki ${D.detay ? 'detay' : ''}"><section class="kart"><div class="bas"><div><h2>Hatırlatmalar</h2></div></div><div class="kay" data-kay="plan">${s.map(({ p: q, d }) => {
    const k = q.videolar.filter(x => x.izlendi).length;
    return `<button class="sat" data-is="plan" data-p="${q.id}" aria-current="${q === p}"><div class="m"><b>${kac(q.ad)}</b><div class="s ${d.vakti ? 'rozet' : ''}">${d.bitti ? 'Tamamlandı' : d.vakti ? 'Şimdi izleme vakti' : d.ertelendi ? `Ertelendi: ${anYaz(d.sonraki)}` : d.sonraki ? hatYaz(q.hat) : 'Hatırlatma saati geçti'}</div><div class="cubuk"><i style="width:${k / q.videolar.length * 100}%"></i></div></div><span class="s">${k}/${q.videolar.length}</span></button>`;
  }).join('')}</div></section><section class="kart"><div class="bas"><button class="d geri" data-is="geri">Geri</button><div><h2 class="tek">${kac(p.ad)}</h2><p class="s">${n} tamamlandı, ${p.videolar.length - n} bekliyor</p></div><button class="d" data-is="gonder" data-p="${p.id}">Orbel’e gönder</button><button class="d" data-is="duzenle" data-p="${p.id}">Düzenle</button></div>
  <div class="kay" data-kay="pv">${p.videolar.map(x => `<div class="sat ${x.izlendi ? 'izlendi' : ''}"><button class="tikd" data-is="${x.izlendi ? 'geriAl' : 'izledim'}" data-p="${p.id}" data-v="${kac(x.id)}" aria-label="${x.izlendi ? 'İzlenmedi yap' : 'İzledim'}: ${kac(x.ad)}"><span class="tik ${x.izlendi ? 'dolu' : ''}">${TIK}</span></button>${kapakD(x)}<div class="m"><b>${kac(x.ad)}</b><div class="s tek">${x === P.siradaki(p) ? '<span class="rozet">Sıradaki</span> · ' : ''}${kac(x.kanal)}</div></div></div>`).join('')}</div></section></div>`;
}

/* ---------- Kitaplık ---------- */
function videoSatir(v) {
  const s = D.secili.has(v.id);
  return `<div class="sat vs">${kapakD(v)}<button class="secd" data-is="sec" data-v="${kac(v.id)}" aria-pressed="${s}"><div class="m"><b>${kac(v.ad)}</b><div class="s tek">${kac(v.kanal)}</div></div><span class="tik">${TIK}</span></button></div>`;
}
/* ---------- Keşfet ---------- */
const KES = [['populer', 'Türkiye’de popüler'], ['abone', 'Aboneliklerim'], ['begeni', 'Beğendiklerim']];
function kesfetEkrani() {
  if (!G.bagliMi()) return kitapEkrani();
  const c = D.kes, kart = v => { const s = D.secili.has(v.id); return `<article class="vk">${kapakD(v)}<button class="secd" data-is="sec" data-v="${kac(v.id)}" aria-pressed="${s}"><div class="m"><b>${kac(v.ad)}</b><div class="s tek">${kac(v.kanal)}</div></div><span class="tik">${TIK}</span></button></article>`; };
  return `<div class="ara"><input id="ara" type="search" enterkeyhint="search" autocomplete="off" placeholder="YouTube’da ara" aria-label="YouTube’da ara" value="${kac(D.q || '')}"><button class="d ana" data-is="ara">Ara</button></div>
  <div class="cip" data-kay="cip">${D.kesAd === 'ara' ? `<button class="d" aria-pressed="true">“${kac(D.sonQ)}”</button>` : ''}${KES.map(([k, a]) => `<button class="d" data-is="kes2" data-k="${k}" aria-pressed="${D.kesAd === k}">${a}</button>`).join('')}</div>
  <div class="kay izg" data-kay="kes" style="padding-bottom:${D.secili.size ? 90 : 8}px">${c?.hata ? hataKutu(c.hata.kod === 'kota' && D.kesAd === 'ara' ? 'arama_kota' : c.hata.kod, c.hata.ayrinti) : ''}<div class="vg">${c ? c.videolar.map(kart).join('') : ''}${!c || c.yukleniyor ? '<div class="vk bk"><div class="kpk"></div></div>'.repeat(c?.videolar.length ? 3 : 9) : ''}</div>
  ${c && !c.yukleniyor && !c.hata && !c.videolar.length ? `<p class="s" style="padding:30px;text-align:center">${D.kesAd === 'abone' ? 'Aboneliklerinden video gelmedi.' : 'Video bulunamadı.'}</p>` : ''}${c?.sonraki && !c.yukleniyor ? '<div style="padding:16px;text-align:center"><button class="d" data-is="dahaK">Daha fazla göster</button></div>' : ''}</div>`;
}
function kesAc(ad) {
  D.kesAd = ad; D.kes = { videolar: [], atlanan: 0, sonraki: undefined, yukleniyor: false, hata: null, id: ad, q: D.sonQ };
  sayfaGetir(D.kes, D.kes).then(() => {}); basa('kes');
}
function kitapEkrani() {
  if (!G.bagliMi()) return (D.hata || G.suresiDoldu() ? hataKutu(D.hata || 'oturum_bitti') : '') + `<div class="kart" style="flex:1;display:flex"><div class="bos"><h2>YouTube listelerin burada görünecek</h2><p class="s">Orbel yalnızca okuma izni ister; hesabında hiçbir şeyi değiştiremez.</p>${baglanDugme()}</div></div>`;
  const c = D.icerik, satir = (id, ad, alt, kpk) => `<button class="sat" data-is="ac" data-l="${kac(id)}" aria-current="${D.acik?.id === id}"><div class="kpk">${kpk}</div><div class="m"><b>${kac(ad)}</b><div class="s">${alt}</div></div></button>`;
  return `<div class="ara"><input id="link" type="url" inputmode="url" autocomplete="off" placeholder="YouTube bağlantısı yapıştır" aria-label="YouTube bağlantısı"><button class="d ana" data-is="linkEkle">Ekle</button></div>
  ${D.listeHata ? hataKutu(D.listeHata.kod, D.listeHata.ayrinti) : ''}
  <div class="iki ${D.detay ? 'detay' : ''}"><section class="kart"><div class="bas"><div><h2>Listelerim</h2></div></div><div class="kay" data-kay="liste">
  ${satir('begeni', 'Beğendiğim videolar', 'YouTube', '')}${D.elle.length ? satir('elle', 'Bağlantıyla eklenenler', `${D.elle.length} video`, resim(D.elle[0].kapak)) : ''}
  ${D.listeler ? D.listeler.map(l => satir(l.id, l.ad, `${l.adet} video`, resim(l.kapak))).join('') || '<p class="s" style="padding:16px 20px">Bu hesapta oynatma listesi yok. İstediğin bir listenin bağlantısını yukarıya yapıştırabilirsin.</p>' : D.listeHata ? '' : '<p class="s" style="padding:16px 20px">Listeler getiriliyor…</p>'}</div></section>
  <section class="kart">${!D.acik ? '<div class="bos"><h2>Bir liste aç</h2><p class="s">Videoları tek tek ya da listenin tamamını seçebilirsin.</p></div>' : `<div class="bas"><button class="d geri" data-is="geri">Geri</button><div><h2 class="tek">${kac(D.acik.ad)}</h2>${c?.atlanan ? `<p class="s">${c.atlanan} silinmiş ya da özel video gösterilmiyor</p>` : ''}</div>${c?.videolar.length ? `<button class="d" data-is="hepsi" ${c.yukleniyor ? 'disabled' : ''}>${c.yukleniyor ? 'Getiriliyor…' : !c.sonraki && c.videolar.every(v => D.secili.has(v.id)) ? 'Seçimi kaldır' : 'Tümünü seç'}</button>` : ''}</div>
  <div class="kay" data-kay="video" style="padding-bottom:${D.secili.size ? 90 : 0}px">${c?.hata ? hataKutu(c.hata.kod, c.hata.ayrinti) : ''}${!c || (c.yukleniyor && !c.videolar.length) ? '<p class="s" style="padding:16px 20px">Videolar getiriliyor…</p>' : c.videolar.map(videoSatir).join('') || (c.hata ? '' : '<p class="s" style="padding:16px 20px">Bu listede gösterilebilen video yok.</p>')}${c?.sonraki && !c.yukleniyor ? '<div style="padding:16px;text-align:center"><button class="d" data-is="daha">Daha fazla göster</button></div>' : ''}</div>`}</section></div>`;
}

/* ---------- Hesap ---------- */
const kod = (b, d) => `<div><span class="s">${b}</span><div class="kod"><code>${kac(d)}</code><button class="d" data-is="kopya" data-d="${kac(d)}">Kopyala</button></div></div>`;
function hesapEkrani() {
  const b = G.bagliMi();
  return `${D.hata ? hataKutu(D.hata) : G.suresiDoldu() ? hataKutu('oturum_bitti') : ''}<div class="iki hesap" style="grid-template-columns:1fr 1fr"><section class="kart"><div class="kay ic"><h2>${b ? 'Google’a bağlısın' : 'Google bağlantısı'}</h2>
  ${b ? `<p>${D.kanal ? `YouTube kanalı: <b>${kac(D.kanal.ad)}</b>` : D.kanal === null ? 'Bu hesapta YouTube kanalı yok; listeler boş görünebilir.' : 'Kanal bilgisi henüz alınamadı.'}</p><p class="s">İzin saat ${saatYaz(G.bitis())}’e kadar geçerli.</p><div class="dizi"><button class="d" data-is="kes" ${D.mesgul ? 'disabled' : ''}>Bağlantıyı kes</button></div>`
    : `<p class="s">Şifreni yalnızca Google’ın kendi sayfasında yazarsın. Orbel yalnızca okuma izni alır.</p><div class="dizi">${baglanDugme()}<button class="d" data-is="${G.mobilMi() ? 'pencere' : 'yonlendir'}" ${D.mesgul ? 'disabled' : ''}>${G.mobilMi() ? 'Pencereyle dene' : 'Aynı sekmede bağlan'}</button></div>`}
  <h3>YouTube’un vermediği listeler</h3><ul class="s"><li>İzleme geçmişi ve Daha Sonra İzle başka uygulamalara kapalı. Oradaki bir videoyu bağlantısını yapıştırarak ekleyebilirsin.</li><li>YouTube ana sayfandaki kişisel öneriler de verilmiyor. Keşfet’te arama, popüler videolar ve aboneliklerin var.</li><li>Burada sonuna kadar izlediğin video kendiliğinden izlendi olur. YouTube’da izlersen İzledim’e dokun.</li></ul>
  <h3>Hatırlatma nasıl gelir?</h3><p class="s">Sayfa açıkken burada görünür. Kapalıyken de gelmesi için hatırlatmada “Takvime ekle”ye dokun; iPad’in kendi Takvim uygulaması haber verir.</p><p class="s">Kayıtlar yalnızca bu tarayıcıda durur. Safari verilerini silersen ya da siteyi uzun süre açmazsan silinebilir.</p></div></section>
  <section class="kart"><div class="kay ic"><h2>Google Cloud değerleri</h2><p class="s">Orbel Test projesindeki istemcide şu ikisi kayıtlı olmalı.</p>${kod('Authorized JavaScript origins', ORIGIN)}${kod('Authorized redirect URIs', REDIRECT_URI)}<div class="dizi"><a class="d" href="${ISTEMCI_AYAR}" target="_blank" rel="noopener">İstemci ayarını aç</a><a class="d" href="${API_AC}" target="_blank" rel="noopener">YouTube API’yi aç</a></div><p class="s" style="overflow-wrap:anywhere">Client ID: ${CLIENT_ID}</p></div></section></div>`;
}

/* ---------- çizim ---------- */
const MENU = [['sira', 'Sıradaki', '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'], ['kesfet', 'Keşfet', '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>'], ['kitap', 'Listelerim', '<rect x="3" y="5" width="18" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>'], ['hesap', 'Hesap', '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.500-5.500 7-5.500s6.200 1.900 7 5.500"/>']];
function ciz() {
  const odak = document.activeElement?.id, link = $('#link')?.value; if ($('#ara')) D.q = $('#ara').value;
  const kay = Object.fromEntries([...document.querySelectorAll('[data-kay]')].map(e => [e.dataset.kay, e.scrollTop]));
  $('#ekran').innerHTML = { sira: siraEkrani, kesfet: kesfetEkrani, kitap: kitapEkrani, hesap: hesapEkrani }[D.sayfa]();
  document.querySelectorAll('[data-kay]').forEach(e => e.scrollTop = kay[e.dataset.kay] || 0);
  if (link && $('#link')) $('#link').value = link; if (odak === 'link' || odak === 'ara') { const g = $('#' + odak); g?.focus(); try { g?.setSelectionRange(g.value.length, g.value.length); } catch {} }
  $('#menu').innerHTML = MENU.map(([k, a, s]) => `<button data-sayfa="${k}" ${D.sayfa === k ? 'aria-current="page"' : ''}>${simge(s)}${a}</button>`).join('');
  const n = D.secili.size; $('#secim').hidden = !n || !['kitap', 'kesfet'].includes(D.sayfa);
  $('#secim').innerHTML = n ? `<b>${n} video</b><button class="d" data-is="temizle">Temizle</button><button class="d" data-is="gonder">Orbel’e gönder</button><button class="d ana" data-is="kur">Hatırlatma kur</button>` : '';
}
const basa = k => { const e = document.querySelector(`[data-kay=${k}]`); if (e) e.scrollTop = 0; };

/* ---------- YouTube yükleme ---------- */
const hataAl = e => { if (!e.kod) console.error(e); const h = { kod: e.kod || 'api', ayrinti: e.kod === 'api' || !e.kod ? e.ayrinti || e.message : '' }; if (h.kod === 'oturum_bitti') D.hata = 'oturum_bitti'; return h; };
async function yukle() {
  if (!G.bagliMi()) return;
  D.listeHata = null; D.listeler = null; ciz();
  const [k, l] = await Promise.allSettled([Y.kanalim(), Y.listelerim()]);
  if (k.status === 'fulfilled') D.kanal = k.value;
  if (l.status === 'fulfilled') D.listeler = l.value;
  // Kanalı olmayan hesapta listeler 404/channelNotFound döner: hata değil, boş liste.
  else if (k.status === 'fulfilled' && k.value === null) D.listeler = [];
  else D.listeHata = hataAl(l.reason);
  ciz();
}
const kaynak = (l, s) => l.id === 'begeni' ? Y.begenilen(s) : l.id === 'populer' ? Y.populer(s) : l.id === 'abone' ? Y.abonelik(s) : l.id === 'ara' ? Y.ara(l.q, s) : Y.listeSayfa(l.id, s);
const gorunur = c => D.icerik === c || D.kes === c;
async function sayfaGetir(c, l) {
  c.yukleniyor = true; c.hata = null; if (gorunur(c)) ciz();
  try {
    const r = await kaynak(l, c.sonraki); const var_ = new Set(c.videolar.map(v => v.id));
    for (const v of r.videolar) if (!var_.has(v.id)) { var_.add(v.id); c.videolar.push(v); }
    c.atlanan += r.atlanan; c.sonraki = r.sonraki;
  } catch (e) { c.hata = hataAl(e); }
  c.yukleniyor = false; if (gorunur(c)) ciz();
  return !c.hata;
}
function listeAc(l) {
  D.acik = l; D.detay = true;
  D.icerik = { videolar: l.id === 'elle' ? D.elle : [], atlanan: 0, sonraki: undefined, yukleniyor: false, hata: null };
  ciz(); basa('video');
  if (l.id !== 'elle') sayfaGetir(D.icerik, l);
}

/* ---------- bağlantı ---------- */
async function baglan(yol) {
  D.hata = null;
  if (yol === 'yon') { const r = G.yonlendir(); if (r.hata) D.hata = r.hata; else D.mesgul = true; return ciz(); }
  const bekle = G.pencereyleBaglan(); // dokunuşla aynı anda açılmalı, önce await yok
  D.mesgul = true; ciz();
  sonuc(await bekle);
}
function sonuc(r) {
  D.mesgul = false;
  if (!r) return ciz();
  if (r.hata) { D.hata = r.hata; if (!planlar.length || D.sayfa !== 'sira') D.sayfa = 'hesap'; return ciz(); }
  D.hata = null; D.sayfa = 'kesfet'; D.detay = false; D.kes = null; kesAc('populer'); bildir('Google izni alındı.'); yukle();
}

/* ---------- pencereler ---------- */
const pen = $('#pencere');
const pAc = h => { pen.innerHTML = `<div class="pn">${h}</div>`; if (!pen.open) pen.showModal(); };
let form;
function formAc(plan) {
  const y = new Date(Date.now() + 864e5), vid = plan ? plan.videolar : [...D.secili.values()];
  const h = plan?.hat;
  form = { plan, vid, ad: plan?.ad || (vid.length === 1 ? vid[0].ad : D.acik && vid.every(v => D.icerik?.videolar.includes(v)) ? D.acik.ad : `${vid.length} video`), tur: h?.tur || (vid.length === 1 ? 'bir' : 'gun'), saat: h?.saat || '20:00', tarih: h?.tarih || new Date(y - y.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), gunler: h?.gunler?.length ? [...h.gunler] : [new Date().getDay()] };
  formCiz();
}
function formOku() { for (const k of ['ad', 'saat', 'tarih']) { const e = $('#f-' + k); if (e) form[k] = e.value; } }
function formCiz() {
  const f = form, s = (k, a) => `<button data-is="tur" data-k="${k}" aria-pressed="${f.tur === k}">${a}</button>`;
  pAc(`<h2>${f.plan ? 'Hatırlatmayı düzenle' : 'Hatırlatma kur'}</h2><label class="alan"><span>Ad</span><input id="f-ad" maxlength="120" value="${kac(f.ad)}"></label>
  <div class="alan"><span>Ne zaman?</span><div class="sec">${s('bir', 'Bir kez')}${s('gun', 'Her gün')}${s('hafta', 'Haftalık')}${s('gunler', 'Günler')}</div></div>
  ${f.tur === 'hafta' || f.tur === 'gunler' ? `<div class="gun">${GUNSIRA.map(g => `<button data-is="gun" data-g="${g}" aria-pressed="${f.gunler.includes(g)}">${GUN[g]}</button>`).join('')}</div>` : ''}
  <div class="dizi">${f.tur === 'bir' ? `<label class="alan" style="flex:1"><span>Gün</span><input id="f-tarih" type="date" value="${f.tarih}"></label>` : ''}<label class="alan" style="flex:1"><span>Saat</span><input id="f-saat" type="time" value="${f.saat}"></label></div>
  <p class="s">${f.vid.length > 1 ? f.tur === 'bir' ? 'Seçilen saatte listendeki sıradaki video hatırlatılır.' : `Her seferinde sıradaki video hatırlatılır. İzledim dedikçe ${f.vid.length} video sırayla ilerler.` : 'İzledim diyene kadar bekleyenlerde kalır.'}</p>
  <div class="dizi" style="justify-content:flex-end">${f.plan ? '<button class="d" data-is="sil" style="margin-right:auto">Sil</button><button class="d" data-is="takvim" data-p="' + f.plan.id + '">Takvime ekle</button>' : ''}<button class="d" data-is="kapat">Vazgeç</button><button class="d ana" data-is="kaydet">Kaydet</button></div>`);
}
function formKaydet() {
  formOku(); const f = form, t = Date.now();
  if (!f.saat) return bildir('Saat seç.');
  if (f.tur === 'bir' && !f.tarih) return bildir('Gün seç.');
  if ((f.tur === 'hafta' || f.tur === 'gunler') && !f.gunler.length) return bildir('En az bir gün seç.');
  const hat = { tur: f.tur, saat: f.saat, ...(f.tur === 'bir' && { tarih: f.tarih }), ...((f.tur === 'hafta' || f.tur === 'gunler') && { gunler: f.tur === 'hafta' ? f.gunler.slice(0, 1) : f.gunler }) };
  if (!P.sonrakiAn(hat, t)) return bildir('Bu saat geçmiş. İleri bir zaman seç.');
  let p = f.plan;
  if (p) { p.ad = f.ad.trim() || p.ad; p.hat = hat; p.goruldu = t; p.ertele = null; }
  else {
    p = { id: 'p' + t.toString(36) + Math.random().toString(36).slice(2, 6), ad: f.ad.trim() || 'İzleme listem', videolar: f.vid.map(v => ({ ...v, izlendi: null })), hat, kuruldu: t, goruldu: 0, ertele: null };
    planlar.push(p); D.secili.clear(); navigator.storage?.persist?.().catch(() => {});
  }
  yaz(); if (kayitHatasi) { ciz(); return; }
  D.acikPlan = p.id; D.sayfa = 'sira'; D.detay = false; ciz(); takvimSor(p, !!f.plan);
}
function takvimSor(p, degisti) {
  const n = P.sonrakiAn(p.hat, Date.now());
  pAc(`<h2>${n ? anYaz(n) : 'Kaydedildi'}</h2><p>${degisti ? 'Saat değişti. Eskisini takvime eklediysen önce oradan sil, sonra yenisini ekle.' : 'Hatırlatma kaydedildi. Bu sayfa kapalıyken de haber gelmesi için iPad’in Takvim’ine ekle.'}</p><div class="dizi" style="justify-content:flex-end"><button class="d" data-is="kapat">${degisti ? 'Kapat' : 'Şimdi değil'}</button><button class="d ana" data-is="takvim" data-p="${p.id}">Takvime ekle</button></div>`);
}
function takvimIndir(p, tek) {
  const m = P.takvim(p, REDIRECT_URI, Date.now(), tek);
  if (!m) return bildir('İleri bir hatırlatma saati yok. Önce Düzenle’den yeni saat seç.');
  const u = URL.createObjectURL(new Blob([m], { type: 'text/calendar;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: u, download: 'orbel-hatirlatma.ics' });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60e3);
  pen.close(); bildir('Takvim dosyası hazır. İndirilen dosyaya dokunup “Tümünü Ekle” de.');
}
function erteleAc(p) {
  const y = new Date(); y.setDate(y.getDate() + 1); const [s, d] = p.hat.saat.split(':'); y.setHours(s, d, 0, 0);
  const sec = [['10 dakika', Date.now() + 6e5], ['1 saat', Date.now() + 36e5], ['3 saat', Date.now() + 108e5], ['Yarın ' + p.hat.saat.replace(':', '.'), +y]];
  pAc(`<h2>Ne kadar ertelensin?</h2><div class="dizi">${sec.map(([a, t]) => `<button class="d" style="flex:1 1 40%" data-is="ertelendi" data-p="${p.id}" data-t="${t}">${a}</button>`).join('')}</div><div class="dizi" style="justify-content:flex-end"><button class="d" data-is="kapat">Vazgeç</button></div>`);
}

/* ---------- oynatıcı ---------- */
const oy = $('#oynatici'); let ytApi, oynayan = null, oyn = null;
const videoBul = id => { for (const p of planlar) { const v = p.videolar.find(x => x.id === id); if (v) return v; } return D.secili.get(id) || [D.kes, D.icerik].flatMap(c => c?.videolar || []).find(v => v.id === id) || D.elle.find(v => v.id === id) || null; };
const planBul = id => planlar.find(p => P.siradaki(p)?.id === id) || planlar.find(p => p.videolar.some(v => v.id === id && !v.izlendi));
const apiYukle = () => ytApi ??= new Promise((ok, no) => {
  if (window.YT?.Player) return ok(window.YT);
  window.onYouTubeIframeAPIReady = () => ok(window.YT);
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { ytApi = null; s.remove(); no(); }; document.head.append(s);
});
function oyAlt() {
  const v = videoBul(oynayan) || {}, p = planBul(oynayan), sec = D.secili.has(oynayan);
  $('#oyAlt').innerHTML = `<div class="m"><h2>${kac(v.ad || 'Video')}</h2><p class="s">${kac(v.kanal || '')}</p></div><div class="dizi">${p ? `<button class="d ana" data-is="oyIzledim" data-p="${p.id}">İzledim</button>` : v.id && !planlar.some(q => q.videolar.includes(v)) ? `<button class="d ana" data-is="oySec">${sec ? 'Seçimi kaldır' : 'Seç'}</button>` : ''}<a class="d" href="https://www.youtube.com/watch?v=${encodeURIComponent(oynayan)}" target="_blank" rel="noopener">YouTube’da aç</a><button class="d" data-is="oyKapat">Kapat</button></div>`;
}
function oynat(id) {
  if (!/^[\w-]{11}$/.test(id)) return;
  oyDur(); oynayan = id;
  oy.innerHTML = '<div class="film"><div id="film"></div></div><div id="oyAlt"></div>'; oyAlt();
  if (!oy.open) oy.showModal();
  apiYukle().then(YT => {
    if (oynayan !== id || !oy.open) return;
    oyn = new YT.Player('film', { host: 'https://www.youtube-nocookie.com', videoId: id, width: '100%', height: '100%', playerVars: { playsinline: 1, autoplay: 1, rel: 0, hl: 'tr', origin: location.origin },
      events: { onStateChange: e => { if (e.data === 0) filmBitti(id); }, onError: e => { const n = $('#oyAlt .s'); if (n && oynayan === id) n.textContent = `Burada oynatılamadı (YouTube kodu ${e.data}). “YouTube’da aç”a dokun.`; } } });
  }, filmYok);
}
function filmYok() { const f = oy.querySelector('.film'); if (f) f.innerHTML = '<p>Bu video burada oynatılamıyor. “YouTube’da aç”a dokun.</p>'; }
function filmBitti(id) { const p = planBul(id); if (p && oynayan === id) oyIzledi(p); }
function oyIzledi(p) {
  P.isaretle(p, oynayan, true, Date.now()); yaz(); ciz(); const s = P.siradaki(p);
  oyDur(); oy.querySelector('.film').innerHTML = `<p>${s ? `Sıradaki: ${kac(s.ad)}` : 'Liste tamamlandı.'}</p>`;
  $('#oyAlt').innerHTML = `<div class="m"><h2>İzlendi</h2><p class="s">${kac(p.ad)}: ${p.videolar.filter(v => v.izlendi).length}/${p.videolar.length}</p></div><div class="dizi">${s ? `<button class="d" data-is="oynat" data-v="${kac(s.id)}">Sıradakini izle</button>` : ''}<button class="d ana" data-is="oyKapat">Kapat</button></div>`;
}
function oyDur() { try { oyn?.destroy(); } catch {} oyn = null; }
oy.addEventListener('close', () => { oyDur(); oynayan = null; oy.innerHTML = ''; ciz(); if (/^#izle=/.test(location.hash)) history.replaceState(null, '', location.pathname); });

/* ---------- olaylar ---------- */
const pl = e => planlar.find(p => p.id === e.dataset.p);
// Orbel (Claude sayfası) dış siteye bağlanamadığı için seçim panoyla taşınır.
function gonder(p) {
  const v = p ? p.videolar : [...D.secili.values()];
  const ad = p ? p.ad : v.length === 1 ? v[0].ad : D.acik && v.every(x => D.icerik?.videolar.includes(x)) ? D.acik.ad : `${v.length} video`;
  const m = 'ORBEL-IZLEME ' + JSON.stringify({ ad, videolar: v.slice(0, 500).map(x => ({ id: x.id, ad: x.ad, kanal: x.kanal, sure: x.sure, izlendi: x.izlendi || 0 })), ...(p && { hat: p.hat }) });
  const tamam = () => pAc(`<h2>Kopyalandı</h2><p>Orbel’e dön, İzleme sayfasında “Ekle” ya da “Yapıştır”a dokun ve kutuya yapıştır.</p>${v.length > 500 ? '<p class="s">İlk 500 video kopyalandı.</p>' : ''}<div class="dizi" style="justify-content:flex-end"><button class="d ana" data-is="kapat">Tamam</button></div>`);
  const elle = () => { pAc('<h2>Metni kopyala</h2><p>Tarayıcı kendiliğinden kopyalamadı. Kutudakini kopyalayıp Orbel’e yapıştır.</p><div class="alan"><input id="elle" readonly aria-label="Kopyalanacak metin"></div><div class="dizi" style="justify-content:flex-end"><button class="d" data-is="kapat">Kapat</button></div>'); const e = $('#elle'); e.value = m; e.focus(); e.select(); };
  try { navigator.clipboard.writeText(m).then(tamam, elle); } catch { elle(); }
}
const IS = {
  oynat: e => oynat(e.dataset.v), oyKapat: () => oy.close(), oyIzledim: e => oyIzledi(pl(e)),
  oySec() { const v = videoBul(oynayan); if (!v) return; if (!D.secili.delete(v.id)) D.secili.set(v.id, v); oyAlt(); ciz(); },
  kes2: e => kesAc(e.dataset.k), dahaK: () => sayfaGetir(D.kes, D.kes),
  ara() { const q = $('#ara').value.trim(); if (!q) return; const c = Y.baglantiCoz(q); $('#ara').blur(); if (c?.video && q.length > 11) return oynat(c.video); D.sonQ = q; kesAc('ara'); },
  gonder: e => gonder(e.dataset.p && pl(e)),
  baglan: () => baglan(G.mobilMi() ? 'yon' : 'pencere'), yonlendir: () => baglan('yon'), pencere: () => baglan('pencere'), tazele: yukle,
  async kes() { D.mesgul = true; ciz(); const r = await G.baglantiyiKes(); Object.assign(D, { mesgul: false, hata: null, kanal: undefined, listeler: null, listeHata: null, acik: null, icerik: null, elle: [], kes: null, q: '' }); D.secili.clear(); ciz(); bildir(r.dogrulandi ? 'Bağlantı kesildi, Google’daki izin kaldırıldı.' : 'Bu cihazda çıkış yapıldı. Google’daki izin kaldırılamadı; Google hesabındaki bağlantılardan kaldırabilirsin.'); },
  geri() { D.detay = false; ciz(); },
  plan(e) { D.acikPlan = e.dataset.p; D.detay = true; ciz(); basa('pv'); },
  izledim(e) { const p = pl(e); P.isaretle(p, e.dataset.v, true, Date.now()); yaz(); ciz(); const s = P.siradaki(p); bildir(s ? `Sıradaki: ${s.ad}` : 'Liste tamamlandı. Takvime eklediysen oradaki hatırlatmayı silebilirsin.'); },
  geriAl(e) { P.isaretle(pl(e), e.dataset.v, false, Date.now()); yaz(); ciz(); },
  ertele: e => erteleAc(pl(e)),
  ertelendi(e) { const p = pl(e), t = +e.dataset.t; P.ertele(p, t, Date.now()); yaz(); ciz(); pAc(`<h2>${anYaz(t)}</h2><p>Ertelendi. Sayfa kapalıyken de haber gelmesi için bu saati Takvim’e ekleyebilirsin.</p><div class="dizi" style="justify-content:flex-end"><button class="d" data-is="kapat">Tamam</button><button class="d ana" data-is="takvim" data-p="${p.id}" data-t="${t}">Takvime ekle</button></div>`); },
  takvim: e => takvimIndir(pl(e), +e.dataset.t || undefined),
  duzenle: e => formAc(pl(e)), kur: () => formAc(), kapat: () => pen.close(), kaydet: formKaydet,
  tur(e) { formOku(); form.tur = e.dataset.k; if (form.tur === 'hafta') form.gunler = form.gunler.slice(0, 1); formCiz(); },
  gun(e) { formOku(); const g = +e.dataset.g; form.gunler = form.tur === 'hafta' ? [g] : form.gunler.includes(g) ? form.gunler.filter(x => x !== g) : [...form.gunler, g]; formCiz(); },
  sil() { pAc(`<h2>“${kac(form.plan.ad)}” silinsin mi?</h2><p>İzleme ilerlemen de silinir. Takvime eklediysen oradan ayrıca silmen gerekir.</p><div class="dizi" style="justify-content:flex-end"><button class="d" data-is="kapat">Vazgeç</button><button class="d ana" data-is="silOnay">Sil</button></div>`); },
  silOnay() { planlar = planlar.filter(p => p !== form.plan); D.acikPlan = null; D.detay = false; yaz(); pen.close(); ciz(); },
  ac(e) { const id = e.dataset.l; listeAc(id === 'begeni' ? { id, ad: 'Beğendiğim videolar' } : id === 'elle' ? { id, ad: 'Bağlantıyla eklenenler' } : D.listeler.find(l => l.id === id)); },
  sec(e) { const v = videoBul(e.dataset.v); if (!D.secili.delete(v.id)) D.secili.set(v.id, v); ciz(); },
  daha: () => sayfaGetir(D.icerik, D.acik),
  async hepsi() {
    const c = D.icerik, l = D.acik;
    if (!c.sonraki && c.videolar.every(v => D.secili.has(v.id))) { c.videolar.forEach(v => D.secili.delete(v.id)); return ciz(); }
    while (c.sonraki) if (!await sayfaGetir(c, l) || D.icerik !== c) return;
    c.videolar.forEach(v => D.secili.set(v.id, v)); ciz();
  },
  temizle() { D.secili.clear(); ciz(); },
  async linkEkle() {
    const g = $('#link'), c = Y.baglantiCoz(g.value);
    if (!c) return bildir('Bu bir YouTube video ya da liste bağlantısı değil.');
    try {
      if (c.liste) { const l = await Y.listeBilgi(c.liste); D.listeler ||= []; if (!D.listeler.some(x => x.id === l.id)) D.listeler.unshift(l); g.value = ''; return listeAc(l); }
      const [v] = await Y.videolar([c.video]); if (!v) throw new Y.YTHata('bulunamadi');
      if (!D.elle.some(x => x.id === v.id)) D.elle.unshift(v); D.secili.set(v.id, v); g.value = ''; listeAc({ id: 'elle', ad: 'Bağlantıyla eklenenler' });
    } catch (e) { const h = hataAl(e); bildir(hataBilgi(h.kod)[0] + '. ' + (h.ayrinti || hataBilgi(h.kod)[1])); ciz(); }
  },
  async kopya(e) { try { await navigator.clipboard.writeText(e.dataset.d); bildir('Kopyalandı.'); } catch { getSelection().selectAllChildren(e.previousElementSibling); bildir('Değer seçildi, Kopyala’ya dokun.'); } },
};
document.addEventListener('click', o => {
  const e = o.target.closest('[data-is],[data-sayfa]'); if (!e) return;
  if (e.dataset.sayfa) { D.sayfa = e.dataset.sayfa; D.detay = false; if (D.sayfa === 'sira') D.acikPlan = null; if (D.sayfa === 'kesfet' && !D.kes && G.bagliMi()) return kesAc('populer'); return ciz(); }
  IS[e.dataset.is]?.(e);
});
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; if (e.target.id === 'link') IS.linkEkle(); if (e.target.id === 'ara') IS.ara(); });

/* ---------- açılış ---------- */
function planBaglantisi() { const m = /^#plan=(\w+)$/.exec(location.hash); if (m && planlar.some(p => p.id === m[1])) { D.acikPlan = m[1]; D.sayfa = 'sira'; } }
const donus = G.donusuIsle();
planBaglantisi();
if (donus) sonuc(donus); else { ciz(); yukle(); }
G.gisYukle().catch(() => {});
// Orbel’deki “İzle” buraya #izle=VIDEO ile gelir; oynatmak için Google girişi gerekmez.
const izleBag = () => { const m = /^#izle=([\w-]{11})$/.exec(location.hash); if (m) oynat(m[1]); };
izleBag(); addEventListener('hashchange', izleBag);
addEventListener('pageshow', e => { if (e.persisted) { const r = G.donusuIsle(); D.mesgul = false; r ? sonuc(r) : ciz(); } });
addEventListener('hashchange', () => { planBaglantisi(); ciz(); });
// Vakti gelen hatırlatmayı sayfa açıkken göster.
let bilinen = new Set(siraliPlanlar().filter(x => x.d.vakti).map(x => x.p.id)), bagliydi = G.bagliMi();
function bak() {
  const v = siraliPlanlar().filter(x => x.d.vakti), yeni = v.find(x => !bilinen.has(x.p.id)), b = G.bagliMi();
  const degisti = yeni || v.length !== bilinen.size || b !== bagliydi; bilinen = new Set(v.map(x => x.p.id)); bagliydi = b;
  if (yeni) { bildir(`İzleme vakti: ${P.siradaki(yeni.p).ad}`); if (!pen.open && D.sayfa === 'sira') D.acikPlan = yeni.p.id; }
  if (degisti && !pen.open && !oy.open) ciz();
}
setInterval(bak, 10e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) bak(); });
