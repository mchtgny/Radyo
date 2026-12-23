# Takip Defteri, iPhone tarafı

Web uygulamasının iPhone'da yapamadığı iki işi yapar:

- **Alarm:** AlarmKit ile kurulur. Ekran kapalıyken, telefon sessizdeyken ve Odak açıkken de çalar, erteleme düğmesi kilit ekranındadır. iOS 26 ister.
- **Hatırlatmalar:** Not, namaz vakti, ilaç, kilo ve sayaç uyarıları kilit ekranına ve Bildirim Merkezi'ne düşer.

## Canlıya alırken

1. Uygulamanın sayfasını ve resimlerini `Uygulama/www/` içine koy (`index.html` deneme sayfasının yerine geçer).
2. Sayfaya `takip-kopru.js` dosyasını ekle, veriler değişince `takipKopru.yolla(alarmlar, bildirimler)` çağır.
3. Apple Developer hesabıyla imzala, TestFlight'a yükle.

`.github/workflows/takip-ios.yml` her değişiklikte projeyi derler, birim testlerini ve benzetimde "uygulama arka plandayken alarm çalıyor mu, bildirim geliyor mu" testlerini çalıştırır.
